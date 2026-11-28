# I/O for direct, offline analyses of prepared stage-04 project tables.

stage04_require <- function(condition, reason) {
  if (!isTRUE(condition)) stop(errorCondition(reason, class = "stage04_input_error"))
}

stage04_config <- function(config, fields, constants) {
  stage04_require(is.list(config) && !anyDuplicated(names(config)) &&
    setequal(names(config), c(fields, names(constants))), "configuration_fields_invalid")
  for (key in names(constants)) {
    stage04_require(identical(config[[key]], constants[[key]]), paste0(key, "_invalid"))
  }
}

stage04_text <- function(value) {
  is.character(value) && !anyNA(value) && all(nzchar(trimws(value)))
}

stage04_finite <- function(value) {
  is.numeric(value) && all(is.finite(value))
}

stage04_years <- function(value) {
  stage04_finite(value) && all(value > 0 & value == floor(value))
}

stage04_external <- function(path) {
  stage04_require(length(path) == 1L && stage04_text(path), "path_required")
  absolute <- as.character(fs::path_abs(path))
  current <- absolute
  repeat {
    stage04_require(!isTRUE(fs::is_link(current)), "linked_path_refused")
    stage04_require(!file.exists(file.path(current, ".git")), "external_path_required")
    stage04_require(!tolower(fs::path_file(current)) %in% c("auth", "credentials", "secrets", ".ssh", ".aws"),
      "protected_path_refused")
    parent <- as.character(fs::path_dir(current))
    if (identical(parent, current)) break
    current <- parent
  }
  absolute
}

stage04_paths <- function(config, fields) {
  root <- stage04_external(config$project_root)
  stage04_require(dir.exists(root), "existing_project_required")
  paths <- lapply(c(fields, "output_dir"), function(field) {
    path <- config[[field]]
    stage04_require(length(path) == 1L && stage04_text(path), "path_required")
    path <- stage04_external(fs::path_abs(path, start = root))
    stage04_require(isTRUE(fs::path_has_parent(path, root)), "path_outside_project")
    path
  })
  names(paths) <- c(fields, "output_dir")
  for (field in fields) stage04_file(paths[[field]])
  stage04_require(!file.exists(paths$output_dir) && !dir.exists(paths$output_dir), "fresh_output_required")
  paths
}

stage04_file <- function(path) {
  stage04_require(file.exists(path) && !dir.exists(path) &&
    is.finite(file.info(path)$size) && file.info(path)$size > 0, "input_file_required")
}

stage04_csv <- function(path, ids) {
  data.table::fread(file = path, colClasses = list(character = ids), na.strings = c("", "NA"),
    encoding = "UTF-8", showProgress = FALSE, nThread = 1L)
}

stage04_frame <- function(value, columns, keys, reason) {
  stage04_require(nrow(value) > 0L && !anyDuplicated(names(value)) &&
    all(columns %in% names(value)), paste0(reason, "_columns"))
  value <- value[, columns, with = FALSE]
  stage04_require(!anyNA(value[, keys, with = FALSE]) && !anyDuplicated(value, by = keys),
    paste0(reason, "_keys"))
  value
}

stage04_plan <- function() {
  list(status = "plan_only", input_contents_validated = FALSE, filesystem_writes = FALSE)
}

stage04_publish <- function(output, tables, receipt, plot = NULL) {
  stage04_require(dir.create(output, recursive = TRUE, showWarnings = FALSE), "create_fresh_output_failed")
  for (name in names(tables)) {
    data.table::fwrite(tables[[name]], file.path(output, paste0(name, ".csv")), na = "NA", nThread = 1L)
  }
  if (!is.null(plot)) plot(file.path(output, "group-exposure-gaps.pdf"))
  receipt$status <- "complete"
  receipt$scientific_acceptance <- FALSE
  jsonlite::write_json(receipt, file.path(output, "run-receipt.json"), auto_unbox = TRUE, pretty = TRUE, digits = 16)
  list(status = "complete", scientific_acceptance = FALSE)
}

stage04_cli <- function(run, dependencies) {
  reason <- "analysis_input_or_execution_failed"
  status <- tryCatch({
    value <- withCallingHandlers({
      deps <- c("data.table", "fs", "jsonlite", dependencies)
      stage04_require(all(vapply(deps, requireNamespace, logical(1), quietly = TRUE)), "dependencies_required")
      args <- commandArgs(TRUE)
      stage04_require(length(args) %in% c(2L, 3L) && identical(args[[1L]], "--config") &&
        (length(args) == 2L || identical(args[[3L]], "--execute")), "usage_config_and_optional_execute")
      stage04_file(args[[2L]])
      config <- jsonlite::read_json(args[[2L]], simplifyVector = TRUE)
      run(config, execute = length(args) == 3L)
    }, warning = function(warning) stop("analysis_warning_refused", call. = FALSE))
    cat(jsonlite::toJSON(value, auto_unbox = TRUE), "\n")
    0L
  }, error = function(error) {
    # Parser and filesystem errors can include private rows or paths.
    if (inherits(error, "stage04_input_error")) reason <- conditionMessage(error)
    cat(sprintf('{"status":"failed","reason":"%s"}\n', reason), file = stderr())
    2L
  })
  quit(save = "no", status = status)
}
