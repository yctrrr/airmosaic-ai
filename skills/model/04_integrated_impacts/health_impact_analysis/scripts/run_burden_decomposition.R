# Two-period Shapley accounting for ambient PM2.5 attributable deaths.

burden_shapley <- function(start, end) {
  factors <- names(start)
  stage04_require(identical(names(end), factors) && length(factors) == 4L, "four_aligned_factors_required")
  states <- as.matrix(expand.grid(rep(list(c(FALSE, TRUE)), length(factors))))
  values <- lapply(seq_len(nrow(states)), function(index) {
    inputs <- lapply(seq_along(factors), function(i) {
      if (states[index, i]) end[[i]] else start[[i]]
    })
    Reduce("*", inputs)
  })
  result <- list(burden_start = values[[1L]], burden_end = values[[length(values)]])
  result$change <- result$burden_end - result$burden_start
  for (factor in seq_along(factors)) {
    before <- which(!states[, factor])
    sizes <- rowSums(states[before, , drop = FALSE])
    weights <- 1 / (length(factors) * choose(length(factors) - 1L, sizes))
    after <- before + 2^(factor - 1L)
    marginal <- Map(function(old, new, weight) (values[[new]] - values[[old]]) * weight,
      before, after, weights)
    result[[factors[factor]]] <- Reduce("+", marginal)
  }
  result$closure_error <- result$change - Reduce("+", result[factors])
  scale <- pmax(1, abs(result$burden_start), abs(result$burden_end))
  stage04_require(all(vapply(result, stage04_finite, logical(1))) &&
    all(abs(result$closure_error) <= 1e-10 * scale), "burden_closure_failed")
  result
}

decompose_burden <- function(details, population, years) {
  scale <- population[, .(population_scale = sum(population)), by = .(location_id, year)]
  stage04_require(stage04_finite(scale$population_scale) &&
    all(scale$population_scale > 0), "positive_location_population_required")
  matched <- merge(details, scale, by = c("location_id", "year"))
  matched[, population_structure := population / population_scale]
  matched[, mortality_rate := mortality_rate / 100000]
  matched[, exposure := 1 - RR_reference / RR_baseline]
  stage04_require(all(matched$exposure >= 0 & matched$exposure <= 1), "attributable_fraction_invalid")
  keys <- c("location_id", "sex", "agegroup", "endpoint", "branch")
  factors <- c("population_scale", "population_structure", "mortality_rate", "exposure")
  early <- matched[year == years[1L]]
  late <- matched[year == years[2L]]
  paired <- merge(early[, c(keys, factors), with = FALSE], late[, c(keys, factors), with = FALSE],
    by = keys, suffixes = c("_start", "_end"))
  stage04_require(nrow(paired) == nrow(early) && nrow(paired) == nrow(late), "burden_support_mismatch")
  by_period <- function(period) {
    setNames(lapply(paste0(factors, period), function(column) paired[[column]]), factors)
  }
  result <- burden_shapley(by_period("_start"), by_period("_end"))
  table <- cbind(paired[, keys, with = FALSE], data.table::as.data.table(result))
  metrics <- setdiff(names(result), "closure_error")
  summarise <- function(group) {
    out <- table[, lapply(.SD, sum), by = group, .SDcols = metrics]
    out[, closure_error := change - Reduce("+", .SD), .SDcols = factors]
    stage04_require(all(vapply(out[, c(metrics, "closure_error"), with = FALSE], stage04_finite, logical(1))) &&
      all(abs(out$closure_error) <= 1e-10 * pmax(1, abs(out$burden_start), abs(out$burden_end))),
      "summary_closure_failed")
    out
  }
  list("stratum-contributions" = table,
    "location-endpoint-summary" = summarise(c("location_id", "endpoint", "branch")),
    "endpoint-summary" = summarise(c("endpoint", "branch")),
    "model-total" = summarise("branch"))
}

run_burden_decomposition <- function(config, execute = FALSE) {
  fields <- c("project_root", "lookup_dir", "lookup_version", "model", "gemm_age_mapping",
    "years", "exposure_csv", "population_csv", "mortality_csv", "output_dir", "reference_concentration")
  stage04_config(config, fields, list(schema_version = 1L, pollutant = "PM2.5",
    exposure_metric = "annual_mean", concentration_unit = "ug/m3", population_unit = "persons",
    mortality_rate_unit = "deaths_per_100000_person_year",
    age_scheme = "five_year_lower_bounds_0_to_95",
    baseline_rate_basis = "observed_at_each_period_exposure", below_reference = "floor_at_reference",
    interpolation = "linear"))
  years <- config$years
  stage04_require(length(years) == 2L && stage04_years(years) && diff(years) > 0, "two_ordered_years_required")
  stage04_require(length(config$lookup_version) == 1L && stage04_text(config$lookup_version),
    "lookup_version_required")
  reference <- config$reference_concentration
  stage04_require(length(reference) == 1L && stage04_finite(reference) && reference >= 0,
    "reference_concentration_invalid")
  specification <- hia_model(config$model)
  expected_rule <- if (config$model == "MRBRT2019") "not_applicable" else "80plus_use_80"
  stage04_require(identical(config$gemm_age_mapping, expected_rule), "explicit_gemm_age_mapping_required")
  paths <- stage04_paths(config, c("exposure_csv", "population_csv", "mortality_csv"))
  lookup_dir <- stage04_external(config$lookup_dir)
  stage04_file(stage04_external(file.path(lookup_dir, specification$file)))
  if (!execute) return(stage04_plan())

  location <- c("location_id", "year")
  strata <- c(location, "sex", "agegroup")
  exposure <- stage04_frame(stage04_csv(paths$exposure_csv, "location_id"),
    c(location, "concentration"), location, "exposure")
  population <- stage04_frame(stage04_csv(paths$population_csv, c("location_id", "sex")),
    c(strata, "population"), strata, "population")
  mortality <- stage04_frame(stage04_csv(paths$mortality_csv, c("location_id", "sex", "endpoint")),
    c(strata, "endpoint", "mortality_rate"), c(strata, "endpoint"), "mortality")
  for (value in list(exposure, population, mortality)) {
    stage04_require(setequal(value$year, years), "input_years_mismatch")
  }
  start <- population[year == years[1L]]
  end <- population[year == years[2L]]
  paired <- merge(start, end, by = setdiff(strata, "year"))
  stage04_require(nrow(paired) == nrow(start) && nrow(paired) == nrow(end), "population_support_mismatch")

  lookup <- read_rr_lookup(lookup_dir, config$model, config$gemm_age_mapping)
  exposure[, concentration_baseline := concentration]
  exposure[, concentration_scenario := concentration]
  # Recover the matched strata and period-specific RR and reference RR from the common health evaluator.
  endpoints <- calculate_health_impact(exposure, population, mortality, lookup, reference,
    estimand = "fixed_rate_attributable_difference", below_reference = config$below_reference,
    interpolation = config$interpolation, age_scheme = config$age_scheme,
    baseline_rate_basis = "observed_at_baseline_exposure")
  tables <- decompose_burden(endpoints$details, population, years)
  tables[["population-coverage"]] <- endpoints$coverage
  stage04_publish(paths$output_dir, tables, list(
    analysis = "ambient_pm25_burden_decomposition", years = years, model = config$model,
    lookup_version = config$lookup_version, reference_concentration = reference,
    below_reference = config$below_reference, interpolation = config$interpolation,
    gemm_age_mapping = config$gemm_age_mapping, baseline_rate_basis = config$baseline_rate_basis,
    uncertainty = lookup$uncertainty, factor_combinations = 16L, outcome = "attributable_deaths",
    input_strata = nrow(population), unused_mortality_rows = endpoints$checks$unused_mortality_rows))
}

if (sys.nframe() == 0L) {
  entry <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1L])
  scripts <- dirname(normalizePath(entry))
  source(file.path(scripts, "..", "..", "_shared", "prepared_analysis.R"), local = TRUE)
  source(file.path(scripts, "health_risk.R"), local = TRUE)
  stage04_cli(run_burden_decomposition, "readxl")
}
