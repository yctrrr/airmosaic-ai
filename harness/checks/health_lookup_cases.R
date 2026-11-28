# Synthetic regression cases only. No source-project or research data are read.
args <- commandArgs(TRUE)
stopifnot(length(args) == 2L)
scripts <- args[[1L]]
root <- args[[2L]]
source(file.path(scripts, "health_risk.R"))
source(file.path(scripts, "run_health_impact.R"))
suppressPackageStartupMessages(library(data.table))
dir.create(root, recursive = TRUE)
lookup_dir <- file.path(root, "lookups")
dir.create(lookup_dir)
checks <- 0L
check <- function(value) {
  stopifnot(isTRUE(value))
  checks <<- checks + 1L
}
refuses <- function(expression, code) {
  reason <- tryCatch({ force(expression); "not_refused" }, error = function(error) conditionMessage(error))
  if (!identical(reason, code)) stop(paste("Expected", code, "received", reason))
  check(identical(reason, code))
}

make_sheets <- function(model) {
  endpoints <- hia_model(model)$endpoints
  headers <- character()
  for (endpoint in endpoints) {
    specific <- endpoint %in% c("ihd", "stroke", "ncd+lri")
    ages <- if (specific) seq.int(25L, if (model == "MRBRT2019") 95L else 80L, 5L) else "ALL"
    headers <- c(headers, paste(endpoint, ages, sep = "_"))
  }
  if (model == "GEMM-5COD") headers <- c(headers, paste("ncd+lri", seq.int(25L, 80L, 5L), sep = "_"))
  sheets <- lapply(c(.5, 1, 1.5), function(slope) {
    value <- data.frame(concentration = c(0, 10, 20))
    for (header in headers) value[[header]] <- 1 + slope * c(0, .1, .2)
    value
  })
  stats::setNames(sheets, c("LOW", "MEAN", "UP"))
}
gemm_sheets <- make_sheets("GEMM-5COD")
mrbrt_sheets <- make_sheets("MRBRT2019")
writexl::write_xlsx(gemm_sheets, file.path(lookup_dir, "GEMM_lookup.xlsx"))
writexl::write_xlsx(mrbrt_sheets, file.path(lookup_dir, "MRBRT2019_lookup.xlsx"))
gemm <- read_rr_lookup(lookup_dir, "GEMM-5COD", "80plus_use_80")
total <- read_rr_lookup(lookup_dir, "GEMM-total", "80plus_use_80")
mrbrt <- read_rr_lookup(lookup_dir, "MRBRT2019", "not_applicable")
check(setequal(unique(gemm$data$endpoint), c("copd", "ihd", "lc", "lri", "stroke")))
check(identical(gemm$data[endpoint == "ihd" & agegroup == 95, unique(source_column)], "ihd_80"))
check(identical(mrbrt$data[endpoint == "ihd" & agegroup == 95, unique(source_column)], "ihd_95"))
check(identical(sort(unique(mrbrt$data[agegroup == 0]$endpoint)), "lri"))
check(identical(unique(total$data$endpoint), "ncd+lri"))
check(abs(evaluate_rr(gemm, "copd", 25, 5, "MEAN", "linear") - 1.05) < 1e-14)
refuses(evaluate_rr(gemm, "copd", 25, 21, "MEAN", "linear"), "exposure_outside_lookup_domain")
refuses(read_rr_lookup(lookup_dir, "GEMM-5COD", "not_applicable"), "explicit_gemm_age_mapping_required")
bad <- gemm_sheets
bad$MEAN$copd_ALL <- NA_real_
writexl::write_xlsx(bad, file.path(lookup_dir, "GEMM_lookup.xlsx"))
refuses(read_rr_lookup(lookup_dir, "GEMM-5COD", "80plus_use_80"), "lookup_risk_invalid")
bad <- gemm_sheets
bad$UP <- bad$UP[, !names(bad$UP) %in% "stroke_80"]
writexl::write_xlsx(bad, file.path(lookup_dir, "GEMM_lookup.xlsx"))
refuses(read_rr_lookup(lookup_dir, "GEMM-5COD", "80plus_use_80"), "lookup_branches_misaligned")
writexl::write_xlsx(gemm_sheets, file.path(lookup_dir, "GEMM_lookup.xlsx"))

exposure <- data.table(location_id = "001", year = 2020L,
  concentration_baseline = 20, concentration_scenario = 10)
population <- data.table(location_id = "001", year = 2020L, sex = "male", agegroup = 25L, population = 1000)
mortality <- data.table(location_id = "001", year = 2020L, sex = "male", agegroup = 25L,
  endpoint = c("copd", "ihd", "lc", "lri", "stroke", "dm", "ncd+lri"), mortality_rate = 1000)
calculate <- function(e = exposure, p = population, m = mortality, lookup = gemm,
    estimand = "fixed_rate_attributable_difference", reference = 0) {
  calculate_health_impact(e, p, m, lookup, reference, estimand,
    "floor_at_reference", "linear", "five_year_lower_bounds_0_to_95", "observed_at_baseline_exposure")
}
inputs_before <- list(copy(exposure), copy(population), copy(mortality))
result <- calculate()
central <- result$summary[branch == "MEAN"]
check(abs(central$attributable_baseline - 5 * 10 * (1 - 1 / 1.2)) < 1e-12)
check(abs(central$attributable_scenario - 5 * 10 * (1 - 1 / 1.1)) < 1e-12)
check(abs(central$avoided_deaths - (central$attributable_baseline - central$attributable_scenario)) < 1e-12)
check(central$input_population == 1000 && central$eligible_population == 1000)
check(identical(inputs_before, list(exposure, population, mortality)))
risk_scaled <- calculate(estimand = "risk_scaled_avoided")$summary[branch == "MEAN"]
check(abs(risk_scaled$avoided_deaths - 5 * 10 * (1 - 1.1 / 1.2)) < 1e-12)
check(abs(risk_scaled$avoided_deaths - central$avoided_deaths) > .01)
same <- copy(exposure); same$concentration_scenario <- 20
check(all(calculate(e = same)$summary$avoided_deaths == 0))
at_reference <- copy(exposure); at_reference$concentration_baseline <- 0; at_reference$concentration_scenario <- 0
check(all(calculate(e = at_reference)$summary$attributable_baseline == 0))
worse <- copy(exposure); worse$concentration_baseline <- 10; worse$concentration_scenario <- 20
check(all(calculate(e = worse)$summary$avoided_deaths < 0))
check(all(calculate(e = at_reference, reference = 10)$summary$attributable_baseline == 0))
check(abs(calculate(lookup = total)$summary[branch == "MEAN"]$attributable_baseline -
  central$attributable_baseline / 5) < 1e-12)

child <- copy(population); child$agegroup <- 0L
child_mortality <- copy(mortality); child_mortality$agegroup <- 0L
mixed <- rbind(population, child)
mixed_mortality <- rbind(mortality, child_mortality)
check(calculate(p = mixed, m = mixed_mortality)$summary[branch == "MEAN"]$excluded_population == 1000)
mr <- calculate(p = mixed, m = mixed_mortality, lookup = mrbrt)
check(mr$summary[branch == "MEAN"]$excluded_population == 0)
check(nrow(mr$details[agegroup == 0]) == 3L && all(mr$details[agegroup == 0]$endpoint == "lri"))
refuses(calculate(m = mortality[endpoint != "stroke"]), "mortality_expected_support_missing")
refuses(calculate(m = mortality[endpoint != "dm"], lookup = mrbrt), "mortality_expected_support_missing")
refuses(calculate(e = rbind(exposure, exposure)), "exposure_duplicate_key")
refuses(calculate(p = rbind(population, population)), "population_duplicate_key")
refuses(calculate(m = rbind(mortality, mortality)), "mortality_duplicate_key")
bad_year <- copy(mortality); bad_year$year <- 2019L
refuses(calculate(m = bad_year), "mortality_expected_support_missing")
bad_exposure <- copy(exposure); bad_exposure$concentration_baseline <- NA_real_
refuses(calculate(e = bad_exposure), "exposure_missing_value")
bad_exposure$concentration_baseline <- 21
refuses(calculate(e = bad_exposure), "exposure_outside_lookup_domain")
bad_population <- copy(population); bad_population$population <- -1
refuses(calculate(p = bad_population), "negative_population_or_rate")
bad_population <- copy(population); bad_population$agegroup <- 26L
refuses(calculate(p = bad_population), "agegroup_invalid")
bad_population <- copy(population); bad_population$sex <- "both"
refuses(calculate(p = bad_population), "sex_strata_invalid")
check(all(result$grid$attributable_baseline == result$summary$attributable_baseline))

fwrite(exposure, file.path(root, "exposure.csv"))
fwrite(population, file.path(root, "population.csv"))
fwrite(mortality, file.path(root, "mortality.csv"))
config <- list(schema_version = 1L, project_root = root, lookup_dir = lookup_dir,
  lookup_version = "synthetic", model = "GEMM-5COD", exposure_csv = "exposure.csv",
  population_csv = "population.csv", mortality_csv = "mortality.csv", output_dir = "result",
  reference_concentration = 0, estimand = "fixed_rate_attributable_difference",
  below_reference = "floor_at_reference", interpolation = "linear",
  age_scheme = "five_year_lower_bounds_0_to_95", gemm_age_mapping = "80plus_use_80",
  baseline_rate_basis = "observed_at_baseline_exposure", pollutant = "PM2.5",
  exposure_metric = "annual_mean", concentration_unit = "ug/m3", population_unit = "persons",
  mortality_rate_unit = "deaths_per_100000_person_year")
check(run_health_impact(config)$mode == "plan_only" && !dir.exists(file.path(root, "result")))
check(run_health_impact(config, TRUE)$status == "complete")
saved <- fread(file.path(root, "result", "summary.csv"))
check(abs(saved[branch == "MEAN"]$avoided_deaths - central$avoided_deaths) < 1e-12)
refuses(run_health_impact(config, TRUE), "fresh_output_required")
cfg <- config; cfg$output_dir <- "../escape"
refuses(run_health_impact(cfg), "path_outside_project")
cfg <- config; cfg$output_dir <- "other"; cfg$concentration_unit <- "ppb"
refuses(run_health_impact(cfg), "concentration_unit_invalid")
cfg <- config; cfg$output_dir <- "."
refuses(run_health_impact(cfg), "fresh_output_required")
check(!jsonlite::read_json(file.path(root, "result", "run-receipt.json"))$scientific_acceptance)
refuses(hia_parse(warning("SYNTHETIC_PRIVATE_MARKER")), "input_parse_failed")
cfg <- config; cfg$output_dir <- "parser_failure"
cat("\nSYNTHETIC_PRIVATE_FOOTER_MARKER\n", file = file.path(root, "exposure.csv"), append = TRUE)
refuses(run_health_impact(cfg, TRUE), "input_parse_failed")
check(!dir.exists(file.path(root, cfg$output_dir)))
jsonlite::write_json(cfg, file.path(root, "parser_failure.json"), auto_unbox = TRUE)
cat(jsonlite::toJSON(list(passed = checks, failed = 0, original_data_read = FALSE), auto_unbox = TRUE), "\n")
