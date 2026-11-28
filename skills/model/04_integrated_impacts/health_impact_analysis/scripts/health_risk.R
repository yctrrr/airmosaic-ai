# Read local PM2.5 risk lookups and calculate matched, age-specific mortality.
# Sourcing this file defines functions only; data and execution are explicit.

hia_require <- function(condition, code) {
  if (!isTRUE(condition)) stop(code, call. = FALSE)
}

# Parsers may put private cell/CSV excerpts in warnings as well as errors.
# Reject partial reads and expose only a stable category to R callers.
hia_parse <- function(expression) {
  tryCatch(withCallingHandlers(expression,
    warning = function(warning) stop("input_parse_failed", call. = FALSE)),
    error = function(error) stop("input_parse_failed", call. = FALSE))
}

hia_model <- function(model) {
  hia_require(is.character(model) && length(model) == 1L && !is.na(model), "model_required")
  specification <- switch(model,
    "GEMM-5COD" = list(file = "GEMM_lookup.xlsx", endpoints = c("copd", "ihd", "lc", "lri", "stroke")),
    "GEMM-total" = list(file = "GEMM_lookup.xlsx", endpoints = "ncd+lri"),
    "MRBRT2019" = list(file = "MRBRT2019_lookup.xlsx", endpoints = c("copd", "dm", "ihd", "lc", "lri", "stroke")),
    NULL)
  hia_require(!is.null(specification), "unsupported_model")
  specification$model <- model
  specification
}

hia_numeric <- function(values, code) {
  hia_require(is.numeric(values) && length(values) > 0L && all(is.finite(values)), code)
  values
}

hia_frame <- function(value, columns, keys, label) {
  hia_require(is.data.frame(value) && nrow(value) > 0L &&
    !anyDuplicated(names(value)) && all(columns %in% names(value)), paste0(label, "_columns"))
  value <- data.table::as.data.table(value)[, columns, with = FALSE]
  hia_require(!anyNA(value), paste0(label, "_missing_value"))
  hia_require(!anyDuplicated(value, by = keys), paste0(label, "_duplicate_key"))
  value
}

read_rr_lookup <- function(lookup_dir, model, gemm_age_mapping) {
  specification <- hia_model(model)
  hia_require(requireNamespace("readxl", quietly = TRUE) &&
    requireNamespace("data.table", quietly = TRUE), "lookup_dependencies_required")
  expected_rule <- if (model == "MRBRT2019") "not_applicable" else "80plus_use_80"
  hia_require(identical(gemm_age_mapping, expected_rule), "explicit_gemm_age_mapping_required")
  path <- file.path(lookup_dir, specification$file)
  hia_require(file.exists(path), "lookup_file_missing")
  branches <- c("LOW", "MEAN", "UP")
  hia_require(all(branches %in% hia_parse(readxl::excel_sheets(path))), "lookup_sheets_missing")
  sheets <- lapply(branches, function(branch) {
    value <- as.data.frame(hia_parse(readxl::read_excel(path, sheet = branch,
      .name_repair = "minimal", progress = FALSE)))
    names(value) <- tolower(names(value))
    hia_require(nrow(value) >= 2L && !anyDuplicated(names(value)) &&
      "concentration" %in% names(value), "lookup_columns_invalid")
    concentration <- suppressWarnings(as.numeric(value$concentration))
    hia_require(all(is.finite(concentration)) && all(concentration >= 0) &&
      all(diff(concentration) > 0), "lookup_concentration_invalid")
    value$concentration <- concentration
    value
  })
  names(sheets) <- branches
  hia_require(all(vapply(sheets, function(value)
    identical(value$concentration, sheets$MEAN$concentration) &&
      identical(names(value), names(sheets$MEAN)), logical(1))), "lookup_branches_misaligned")

  # Explicitly expand ALL and the reviewed GEMM 80+ rule. No missing RR filling.
  parts <- list()
  for (endpoint in specification$endpoints) {
    minimum <- if (model == "MRBRT2019" && endpoint == "lri") 0L else 25L
    for (age in seq.int(minimum, 95L, 5L)) {
      age_specific <- endpoint %in% c("ihd", "stroke", "ncd+lri")
      source_age <- if (age_specific) {
        if (model == "MRBRT2019") age else min(age, 80L)
      } else "ALL"
      column <- tolower(paste(endpoint, source_age, sep = "_"))
      hia_require(all(vapply(sheets, function(value) column %in% names(value), logical(1))),
        "lookup_expected_cause_age_missing")
      risks <- lapply(sheets, function(value) {
        risk <- value[[column]]
        hia_numeric(risk, "lookup_risk_invalid")
        hia_require(all(risk > 0), "lookup_risk_invalid")
        risk
      })
      hia_require(all(risks$LOW <= risks$MEAN & risks$MEAN <= risks$UP), "lookup_branch_order_invalid")
      parts[[length(parts) + 1L]] <- data.table::data.table(
        endpoint = endpoint, agegroup = age, source_column = column,
        concentration = sheets$MEAN$concentration,
        RR_LOW = risks$LOW, RR_MEAN = risks$MEAN, RR_UP = risks$UP)
    }
  }
  list(model = model, endpoints = specification$endpoints, file = specification$file,
    domain = range(sheets$MEAN$concentration), gemm_age_mapping = gemm_age_mapping,
    data = data.table::rbindlist(parts),
    uncertainty = "LOW_MEAN_UP_curve_sensitivity_not_aggregate_confidence_intervals")
}

evaluate_rr <- function(lookup, endpoint, agegroup, concentration, branch, interpolation) {
  hia_require(identical(interpolation, "linear"), "explicit_linear_interpolation_required")
  hia_require(branch %in% c("LOW", "MEAN", "UP"), "risk_branch_invalid")
  hia_numeric(concentration, "exposure_invalid")
  hia_require(all(concentration >= lookup$domain[1L] & concentration <= lookup$domain[2L]),
    "exposure_outside_lookup_domain")
  supported <- which(lookup$data$endpoint == endpoint & lookup$data$agegroup == agegroup)
  curve <- lookup$data[supported]
  hia_require(nrow(curve) >= 2L, "risk_support_missing")
  stats::approx(curve$concentration, curve[[paste0("RR_", branch)]],
    xout = concentration, rule = 1L, ties = "ordered")$y
}

calculate_health_impact <- function(exposure, population, mortality, lookup,
    reference_concentration, estimand, below_reference, interpolation,
    age_scheme, baseline_rate_basis) {
  hia_require(identical(age_scheme, "five_year_lower_bounds_0_to_95"), "explicit_age_scheme_required")
  hia_require(identical(baseline_rate_basis, "observed_at_baseline_exposure"), "baseline_rate_basis_invalid")
  hia_require(estimand %in% c("fixed_rate_attributable_difference", "risk_scaled_avoided"), "estimand_invalid")
  hia_require(identical(below_reference, "floor_at_reference"), "explicit_below_reference_rule_required")
  hia_require(identical(interpolation, "linear"), "explicit_linear_interpolation_required")
  hia_require(length(reference_concentration) == 1L && is.numeric(reference_concentration) &&
    is.finite(reference_concentration) && reference_concentration >= lookup$domain[1L] &&
    reference_concentration <= lookup$domain[2L], "reference_outside_lookup_domain")
  hia_require(identical(sort(lookup$endpoints), sort(hia_model(lookup$model)$endpoints)), "model_endpoint_contract")
  location_keys <- c("location_id", "year")
  stratum_keys <- c(location_keys, "sex", "agegroup")
  mortality_keys <- c(stratum_keys, "endpoint")
  exposure <- hia_frame(exposure, c(location_keys, "concentration_baseline", "concentration_scenario"), location_keys, "exposure")
  population <- hia_frame(population, c(stratum_keys, "population"), stratum_keys, "population")
  mortality <- hia_frame(mortality, c(mortality_keys, "mortality_rate"), mortality_keys, "mortality")
  for (value in list(exposure, population, mortality)) {
    hia_require(is.character(value$location_id) && all(nzchar(trimws(value$location_id))), "location_identity_invalid")
    hia_numeric(value$year, "year_invalid")
    hia_require(all(value$year == floor(value$year) & value$year > 0), "year_invalid")
  }
  for (value in list(population, mortality)) {
    hia_require(is.character(value$sex) && all(value$sex %in% c("male", "female")), "sex_strata_invalid")
    hia_numeric(value$agegroup, "agegroup_invalid")
    hia_require(all(value$agegroup %in% seq.int(0L, 95L, 5L)), "agegroup_invalid")
  }
  hia_require(is.character(mortality$endpoint) && all(nzchar(mortality$endpoint)), "endpoint_invalid")
  for (column in c("concentration_baseline", "concentration_scenario")) {
    hia_numeric(exposure[[column]], "exposure_invalid")
    hia_require(all(exposure[[column]] >= lookup$domain[1L] & exposure[[column]] <= lookup$domain[2L]),
      "exposure_outside_lookup_domain")
  }
  hia_numeric(population$population, "population_invalid")
  hia_numeric(mortality$mortality_rate, "mortality_rate_invalid")
  hia_require(all(population$population >= 0) && all(mortality$mortality_rate >= 0), "negative_population_or_rate")
  scope <- unique(population[, location_keys, with = FALSE])
  hia_require(nrow(scope) == nrow(exposure) &&
    nrow(merge(scope, exposure, by = location_keys)) == nrow(scope), "exposure_population_scope_mismatch")

  expected <- data.table::rbindlist(lapply(lookup$endpoints, function(endpoint) {
    minimum <- if (lookup$model == "MRBRT2019" && endpoint == "lri") 0L else 25L
    eligible_indices <- which(population$agegroup >= minimum)
    value <- data.table::copy(population[eligible_indices])
    value[, endpoint := endpoint]
    value
  }))
  hia_require(nrow(expected) > 0L, "no_eligible_population")
  matched <- merge(expected, mortality, by = mortality_keys, all.x = TRUE, sort = FALSE)
  hia_require(nrow(matched) == nrow(expected) && !anyNA(matched$mortality_rate), "mortality_expected_support_missing")
  matched <- merge(matched, exposure, by = location_keys, all.x = TRUE, sort = FALSE)
  matched[, baseline_deaths := population * mortality_rate / 100000]
  hia_require(all(is.finite(matched$baseline_deaths)), "baseline_deaths_nonfinite")

  # Keep fine-age counts intact. Each curve branch uses the same input people/rates.
  details <- list()
  groups <- split(seq_len(nrow(matched)), interaction(matched$endpoint, matched$agegroup, drop = TRUE))
  for (branch in c("LOW", "MEAN", "UP")) {
    value <- data.table::copy(matched)
    value[, `:=`(RR_baseline = NA_real_, RR_scenario = NA_real_, RR_reference = NA_real_)]
    for (indices in groups) {
      endpoint <- value$endpoint[indices[1L]]
      age <- value$agegroup[indices[1L]]
      baseline <- pmax(value$concentration_baseline[indices], reference_concentration)
      scenario <- pmax(value$concentration_scenario[indices], reference_concentration)
      data.table::set(value, indices, "RR_baseline", evaluate_rr(lookup, endpoint, age, baseline, branch, interpolation))
      data.table::set(value, indices, "RR_scenario", evaluate_rr(lookup, endpoint, age, scenario, branch, interpolation))
      data.table::set(value, indices, "RR_reference", rep(evaluate_rr(lookup, endpoint, age,
        reference_concentration, branch, interpolation), length(indices)))
    }
    hia_require(all(is.finite(as.matrix(value[, c("RR_baseline", "RR_scenario", "RR_reference"), with = FALSE]))),
      "evaluated_risk_invalid")
    value[, `:=`(model = lookup$model, branch = branch, estimand = estimand,
      attributable_baseline = baseline_deaths * (1 - RR_reference / RR_baseline))]
    if (estimand == "risk_scaled_avoided") {
      value[, scenario_deaths := baseline_deaths * RR_scenario / RR_baseline]
    } else value[, scenario_deaths := baseline_deaths]
    value[, attributable_scenario := scenario_deaths * (1 - RR_reference / RR_scenario)]
    value[, avoided_deaths := attributable_baseline - attributable_scenario]
    hia_require(all(is.finite(as.matrix(value[, c("scenario_deaths", "attributable_baseline",
      "attributable_scenario", "avoided_deaths"), with = FALSE]))), "mortality_result_nonfinite")
    details[[branch]] <- value
  }
  details <- data.table::rbindlist(details)
  eligible <- unique(expected[, c(stratum_keys, "population"), with = FALSE])
  coverage <- population[, list(input_population = sum(population)), by = location_keys]
  eligible_totals <- eligible[, list(eligible_population = sum(population)), by = location_keys]
  coverage <- merge(coverage, eligible_totals, by = location_keys, all.x = TRUE)
  coverage[is.na(eligible_population), eligible_population := 0]
  coverage[, excluded_population := input_population - eligible_population]
  grid <- details[, list(baseline_deaths = sum(baseline_deaths),
    attributable_baseline = sum(attributable_baseline),
    attributable_scenario = sum(attributable_scenario), avoided_deaths = sum(avoided_deaths)),
    by = c(location_keys, "model", "branch", "estimand")]
  # Locations containing only ineligible ages remain visible, with explicit coverage.
  skeleton <- exposure[, list(model = rep(lookup$model, 3L),
    branch = c("LOW", "MEAN", "UP"), estimand = rep(estimand, 3L)), by = location_keys]
  grid <- merge(skeleton, grid, by = c(location_keys, "model", "branch", "estimand"), all.x = TRUE)
  metrics <- c("baseline_deaths", "attributable_baseline", "attributable_scenario", "avoided_deaths")
  for (column in metrics) data.table::set(grid, which(is.na(grid[[column]])), column, 0)
  grid <- merge(grid, coverage, by = location_keys)
  summary <- grid[, lapply(.SD, sum), by = c("year", "model", "branch", "estimand"),
    .SDcols = c(metrics, "input_population", "eligible_population", "excluded_population")]
  hia_require(all(is.finite(as.matrix(summary[, c(metrics, "input_population", "eligible_population",
    "excluded_population"), with = FALSE]))), "summary_nonfinite")
  list(details = details, grid = grid, summary = summary, coverage = coverage,
    checks = list(expected_cause_age_sex_rows = nrow(expected), matched_rows = nrow(matched),
      unused_mortality_rows = nrow(mortality) - nrow(merge(mortality, expected[, mortality_keys, with = FALSE], by = mortality_keys)),
      reference_concentration = reference_concentration, below_reference = below_reference,
      interpolation = interpolation, age_scheme = age_scheme, gemm_age_mapping = lookup$gemm_age_mapping,
      baseline_rate_basis = baseline_rate_basis, uncertainty = lookup$uncertainty,
      scientific_acceptance = FALSE))
}
