# Direct, offline stage-04 R workflow. Plan by default; fresh external outputs.
# This entry is not a registered run-tool/MCP adapter or operating-system sandbox.

hia_external_path <- function(path, must_exist = TRUE) {
  hia_require(is.character(path) && length(path) == 1L && !is.na(path) && nzchar(path), "path_required")
  absolute <- as.character(fs::path_abs(path))
  current <- absolute
  repeat {
    hia_require(!isTRUE(fs::is_link(current)), "linked_path_refused")
    hia_require(!file.exists(file.path(current, ".git")), "external_path_required")
    parts <- tolower(as.character(fs::path_file(current)))
    hia_require(!parts %in% c("auth", "credentials", "secrets", ".ssh", ".aws"), "protected_path_refused")
    parent <- as.character(fs::path_dir(current))
    if (identical(parent, current)) break
    current <- parent
  }
  if (must_exist) hia_require(file.exists(absolute), "input_path_missing")
  absolute
}

hia_child_path <- function(root, path, must_exist = TRUE) {
  hia_require(is.character(path) && length(path) == 1L && !is.na(path), "path_required")
  selected <- if (fs::is_absolute_path(path)) path else file.path(root, path)
  selected <- hia_external_path(selected, must_exist)
  hia_require(isTRUE(fs::path_has_parent(selected, root)), "path_outside_project")
  selected
}

run_health_impact <- function(config, execute = FALSE) {
  hia_require(requireNamespace("jsonlite", quietly = TRUE) && requireNamespace("fs", quietly = TRUE) &&
    requireNamespace("data.table", quietly = TRUE) && requireNamespace("readxl", quietly = TRUE),
    "health_dependencies_required")
  required <- c("schema_version", "project_root", "lookup_dir", "lookup_version", "model", "exposure_csv",
    "population_csv", "mortality_csv", "output_dir", "reference_concentration", "estimand", "below_reference",
    "interpolation", "age_scheme", "gemm_age_mapping", "baseline_rate_basis", "pollutant", "exposure_metric",
    "concentration_unit", "population_unit", "mortality_rate_unit")
  hia_require(is.list(config) && !is.null(names(config)) && !anyDuplicated(names(config)) &&
    setequal(names(config), required), "configuration_fields_invalid")
  hia_require(identical(config$schema_version, 1L) || identical(config$schema_version, 1), "configuration_version_invalid")
  constants <- c(pollutant = "PM2.5", exposure_metric = "annual_mean", concentration_unit = "ug/m3",
    population_unit = "persons", mortality_rate_unit = "deaths_per_100000_person_year",
    baseline_rate_basis = "observed_at_baseline_exposure", below_reference = "floor_at_reference",
    interpolation = "linear", age_scheme = "five_year_lower_bounds_0_to_95")
  for (key in names(constants)) hia_require(identical(config[[key]], unname(constants[[key]])), paste0(key, "_invalid"))
  hia_require(is.character(config$lookup_version) && length(config$lookup_version) == 1L &&
    !is.na(config$lookup_version) && nzchar(trimws(config$lookup_version)), "lookup_version_required")
  specification <- hia_model(config$model)
  hia_require(identical(config$gemm_age_mapping,
    if (config$model == "MRBRT2019") "not_applicable" else "80plus_use_80"), "explicit_gemm_age_mapping_required")
  hia_require(config$estimand %in% c("fixed_rate_attributable_difference", "risk_scaled_avoided"), "estimand_invalid")
  hia_require(is.numeric(config$reference_concentration) && length(config$reference_concentration) == 1L &&
    is.finite(config$reference_concentration) && config$reference_concentration >= 0, "reference_invalid")
  root <- hia_external_path(config$project_root)
  lookup_dir <- hia_external_path(config$lookup_dir)
  hia_require(dir.exists(root) && dir.exists(lookup_dir), "existing_directories_required")
  inputs <- c(exposure = hia_child_path(root, config$exposure_csv),
    population = hia_child_path(root, config$population_csv), mortality = hia_child_path(root, config$mortality_csv),
    lookup = hia_external_path(file.path(lookup_dir, specification$file)))
  output <- hia_child_path(root, config$output_dir, FALSE)
  hia_require(!file.exists(output) && !isTRUE(fs::is_link(output)), "fresh_output_required")
  hia_require(!any(vapply(inputs, function(path) isTRUE(fs::path_has_parent(path, output)), logical(1))) &&
    !isTRUE(fs::path_has_parent(lookup_dir, output)) && output != lookup_dir, "output_overlaps_inputs")
  for (input in inputs) hia_require(!dir.exists(input) && file.info(input)$size > 0 &&
    file.info(input)$size <= 256 * 1024^2, "input_size_or_type_invalid")
  preview <- list(mode = "plan_only", can_execute = TRUE, model = config$model,
    lookup_file = specification$file, expected_endpoints = specification$endpoints,
    input_contents_validated = FALSE, filesystem_writes = FALSE,
    registered_runner_adapter = FALSE, scientific_acceptance = FALSE)
  if (!isTRUE(execute)) return(preview)

  data.table::setDTthreads(1L)
  lookup <- read_rr_lookup(lookup_dir, config$model, config$gemm_age_mapping)
  # Read identifiers as text so numeric-looking location IDs keep leading zeros.
  exposure <- hia_parse(data.table::fread(inputs[["exposure"]], colClasses = c(location_id = "character"), showProgress = FALSE))
  population <- hia_parse(data.table::fread(inputs[["population"]], colClasses = c(location_id = "character"), showProgress = FALSE))
  mortality <- hia_parse(data.table::fread(inputs[["mortality"]], colClasses = c(location_id = "character"), showProgress = FALSE))
  result <- calculate_health_impact(exposure, population, mortality, lookup,
    config$reference_concentration, config$estimand, config$below_reference, config$interpolation,
    config$age_scheme, config$baseline_rate_basis)
  hia_require(!file.exists(output), "fresh_output_required")
  hia_require(dir.create(output, recursive = TRUE, showWarnings = FALSE), "fresh_output_creation_failed")
  data.table::fwrite(result$details, file.path(output, "stratum_results.csv"))
  data.table::fwrite(result$grid, file.path(output, "location_results.csv"))
  data.table::fwrite(result$summary, file.path(output, "summary.csv"))
  data.table::fwrite(result$coverage, file.path(output, "population_coverage.csv"))
  settings <- config[setdiff(required, c("project_root", "lookup_dir", "exposure_csv", "population_csv", "mortality_csv", "output_dir"))]
  settings$input_files <- as.list(basename(inputs))
  settings$lookup_source_status <- "local_legacy_table_independent_source_and_licence_review_pending"
  jsonlite::write_json(settings, file.path(output, "settings.json"), pretty = TRUE, auto_unbox = TRUE, digits = 16)
  jsonlite::write_json(result$checks, file.path(output, "checks.json"), pretty = TRUE, auto_unbox = TRUE, digits = 16)
  receipt <- list(status = "complete", model = config$model, lookup_version = config$lookup_version,
    input_rows = list(exposure = nrow(exposure), population = nrow(population), mortality = nrow(mortality)),
    output_rows = list(strata = nrow(result$details), locations = nrow(result$grid), summary = nrow(result$summary)),
    input_md5 = as.list(stats::setNames(unname(tools::md5sum(inputs)), names(inputs))),
    recorded_at_utc = format(Sys.time(), "%Y-%m-%dT%H:%M:%SZ", tz = "UTC"),
    R_version = as.character(getRversion()),
    packages = lapply(c("data.table", "readxl", "jsonlite", "fs"), function(package) list(name = package,
      version = as.character(utils::packageVersion(package)))),
    original_project_modified = FALSE, network_used = FALSE, scientific_acceptance = FALSE,
    uncertainty = lookup$uncertainty)
  jsonlite::write_json(receipt, file.path(output, "run-receipt.json"), pretty = TRUE, auto_unbox = TRUE, digits = 16)
  list(status = "complete", model = config$model, stratum_rows = nrow(result$details),
    summary_rows = nrow(result$summary), scientific_acceptance = FALSE)
}

health_cli <- function(args) {
  hia_require(length(args) %in% c(2L, 3L) && identical(args[[1L]], "--config") &&
    (length(args) == 2L || identical(args[[3L]], "--execute")), "usage_config_and_optional_execute")
  hia_require(file.exists(args[[2L]]) && file.info(args[[2L]])$size <= 65536, "configuration_file_invalid")
  config <- hia_parse(jsonlite::read_json(args[[2L]], simplifyVector = TRUE))
  run_health_impact(config, execute = length(args) == 3L)
}

if (sys.nframe() == 0L) {
  entry <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1L])
  source(file.path(dirname(normalizePath(entry)), "health_risk.R"), local = TRUE)
  status <- tryCatch({
    if (!requireNamespace("jsonlite", quietly = TRUE)) stop("jsonlite_required", call. = FALSE)
    value <- withCallingHandlers(health_cli(commandArgs(TRUE)),
      warning = function(warning) stop("health_warning_refused", call. = FALSE))
    cat(jsonlite::toJSON(value, auto_unbox = TRUE, digits = 16), "\n")
    0L
  }, error = function(error) {
    # External paths, table excerpts and arbitrary parser errors remain local.
    cat('{"status":"failed","reason":"health_input_or_execution_failed"}\n', file = stderr())
    2L
  })
  quit(save = "no", status = status)
}
