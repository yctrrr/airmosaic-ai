# Build native forcing inputs and independently evaluate the benchmark objective.
args <- commandArgs(trailingOnly = TRUE)
stopifnot(length(args) == 4L, args[[1]] %in% c("prepare", "verify"))
mode <- args[[1]]
source(file.path(args[[2]], "skills/model/04_integrated_impacts/health_impact_analysis/scripts/health_risk.R"))
risks <- read_rr_lookup(args[[3]], "GEMM-total", "80plus_use_80")
data.table::setDTthreads(1L)
root <- args[[4]]
inputs <- file.path(root, "inputs")
cells <- read.csv(file.path(inputs, "cells.csv"))
reference <- 2.4
risk_branch <- "MEAN"
year <- 2026L

if (mode == "prepare") {
  population <- expand.grid(location_id = cells$location_id,
    agegroup = c(30, 70), sex = c("male", "female"), stringsAsFactors = FALSE)
  cell_index <- match(population$location_id, cells$location_id)
  older <- population$agegroup == 70
  female <- population$sex == "female"
  population$year <- year
  # Fictional totals and age shares differ by cell. Age population enters as counts.
  total <- c(1620000, 680000, 1140000, 475000)
  older_share <- c(.23, .36, .18, .31)
  population$population <- round(total[cell_index] *
    ifelse(older, older_share[cell_index], 1 - older_share[cell_index]) *
    ifelse(female, .51, .49))
  mortality <- population[c("location_id", "year", "agegroup", "sex")]
  mortality$endpoint <- "ncd+lri"
  mortality$mortality_rate <- ifelse(older, 2900, 135) *
    ifelse(female, .89, 1.11) * c(1, 1.14, .94, .88)[cell_index]
  write_new <- function(x, file) {
    stopifnot(!file.exists(file))
    write.csv(x, file, row.names = FALSE)
  }
  write_new(population, file.path(inputs, "population.csv"))
  write_new(mortality, file.path(inputs, "mortality.csv"))
  nodes <- risks$data[risks$data$agegroup == 30L, ]$concentration
  target <- file.path(inputs, "objective.dat")
  stopifnot(!file.exists(target))
  fp <- file(target, open = "wt")
  writeLines(sprintf("%d %d %.17g", nrow(cells), length(nodes), reference), fp)
  writeLines(paste(sprintf("%.17g", nodes), collapse = " "), fp)
  for (i in seq_len(nrow(cells))) {
    row <- cells[i, ]
    counts <- population[population$location_id == row$location_id, ]
    rates <- mortality[mortality$location_id == row$location_id, ]
    stopifnot(identical(counts$agegroup, rates$agegroup), identical(counts$sex, rates$sex))
    writeLines(sprintf("%d %d %.17g %d", row$i, row$j, row$pm_background, nrow(counts)), fp)
    for (g in seq_len(nrow(counts))) {
      lookup_rr <- evaluate_rr(risks, "ncd+lri", counts$agegroup[g], nodes, risk_branch, "linear")
      ref_rr <- evaluate_rr(risks, "ncd+lri", counts$agegroup[g], reference, risk_branch, "linear")
      writeLines(sprintf("%.17g %.17g", counts$population[g] * rates$mortality_rate[g] / 100000, ref_rr), fp)
      writeLines(paste(sprintf("%.17g", lookup_rr), collapse = " "), fp)
    }
  }
  close(fp)
} else {
  out <- file.path(root, "evaluation")
  population <- read.csv(file.path(inputs, "population.csv"))
  mortality <- read.csv(file.path(inputs, "mortality.csv"))
  samples <- read.csv(file.path(out, "native_terminal.csv"))
  base <- samples[samples$case == "baseline", ]
  eval_case <- function(state) {
    j <- match(state$location_id, base$location_id)
    exposure <- data.frame(location_id = state$location_id, year = year,
      concentration_baseline = base$concentration[j],
      concentration_scenario = state$concentration)
    result <- calculate_health_impact(exposure, population, mortality, risks,
      reference, estimand = "fixed_rate_attributable_difference",
      below_reference = "floor_at_reference", interpolation = "linear",
      age_scheme = "five_year_lower_bounds_0_to_95",
      baseline_rate_basis = "observed_at_baseline_exposure")
    result$grid[result$grid$branch == risk_branch,
      c("location_id", "attributable_scenario"), with = FALSE]
  }
  output <- do.call(rbind, lapply(split(samples, samples$case), function(state) {
    value <- eval_case(state)
    value$case <- state$case[1L]
    value
  }))
  target <- file.path(out, "r_mortality.csv")
  stopifnot(!file.exists(target))
  write.csv(output, target, row.names = FALSE)
  # Independent numerical derivative of the project risk function at baseline.
  epsilon <- 1e-6
  upper <- lower <- base
  upper$concentration <- base$concentration + epsilon
  lower$concentration <- base$concentration - epsilon
  plus <- eval_case(upper)
  minus <- eval_case(lower)
  minus <- minus[match(plus$location_id, minus$location_id), ]
  slope <- data.frame(location_id = plus$location_id,
    r_dJ_dC = (plus$attributable_scenario - minus$attributable_scenario) / (2 * epsilon))
  target <- file.path(out, "r_risk_slope.csv")
  stopifnot(!file.exists(target))
  write.csv(slope, target, row.names = FALSE)
}
