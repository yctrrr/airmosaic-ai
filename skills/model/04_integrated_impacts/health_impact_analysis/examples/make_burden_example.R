# Generate a miniature fictional GEMM-total workbook and two-period inputs.
args <- commandArgs(TRUE)
entry <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1L])
examples <- dirname(normalizePath(entry))
source(file.path(examples, "..", "..", "_shared", "prepared_analysis.R"))
stopifnot(length(args) == 1L)
root <- stage04_external(args[[1L]])
stopifnot(!file.exists(root), dir.create(root, recursive = TRUE))
lookup <- file.path(root, "lookup")
stopifnot(dir.create(lookup))

curve <- data.frame(concentration = c(0, 10, 20))
for (age in seq.int(25L, 80L, 5L)) curve[[paste0("NCD+LRI_", age)]] <- c(1, 1.25, 2)
writexl::write_xlsx(list(LOW = curve, MEAN = curve, UP = curve), file.path(lookup, "GEMM_lookup.xlsx"))

exposure <- data.frame(location_id = "001", year = c(2020L, 2021L), concentration = c(10, 20))
population <- data.frame(location_id = "001", year = rep(exposure$year, each = 2L), sex = "male",
  agegroup = rep(c(25L, 30L), 2L), population = c(50000, 50000, 50000, 100000))
mortality <- population[c("location_id", "year", "sex", "agegroup")]
mortality$endpoint <- "ncd+lri"
mortality$mortality_rate <- c(80, 120, 120, 180)
for (name in c("exposure", "population", "mortality")) {
  utils::write.csv(get(name), file.path(root, paste0(name, ".csv")), row.names = FALSE)
}
config <- jsonlite::read_json(file.path(examples, "burden_task.json"), simplifyVector = TRUE)
config$project_root <- root
config$lookup_dir <- lookup
jsonlite::write_json(config, file.path(root, "task.json"), auto_unbox = TRUE, pretty = TRUE)
