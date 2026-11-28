# Population-weighted exposure and rank-based inequality on a matched grid.

exposure_midrank <- function(score, weight) {
  masses <- data.table::data.table(score, weight)[, .(mass = sum(weight)), by = score]
  data.table::setorder(masses, score)
  masses[, midpoint := (cumsum(mass) - mass / 2) / sum(mass)]
  masses$midpoint[match(score, masses$score)]
}

exposure_group <- function(score, weights, count) {
  # Keep tied socioeconomic scores and indivisible grid cells together.
  pmin(count, floor(exposure_midrank(score, weights) * count) + 1L)
}

exposure_concentration_index <- function(concentration, population, rank) {
  active <- population > 0
  if (any(concentration[active] < 0)) return(NA_real_)
  weight <- population / sum(population)
  average <- sum(weight * concentration)
  if (average == 0) return(NA_real_)
  2 * sum(weight * (concentration / average) * (rank - 0.5))
}

exposure_matched_support <- function(grid, concentrations, years, sources) {
  unit <- c("region_id", "grid_id")
  keys <- c(unit, "year")
  sites <- grid[, .(years_present = .N), by = unit]
  stage04_require(all(sites$years_present == length(years)), "grid_year_panel_incomplete")
  aligned <- merge(concentrations, grid[, keys, with = FALSE], by = keys)
  stage04_require(nrow(aligned) == nrow(concentrations), "exposure_outside_grid_roster")
  present <- concentrations[!is.na(concentration), .(n_sources = .N), by = keys]
  grid <- merge(grid, present, by = keys, all.x = TRUE)
  grid[, matched := all(!is.na(rank_value) & !is.na(n_sources) & n_sources == length(sources)), by = unit]
  coverage <- grid[, .(input_cells = .N, retained_cells = sum(matched),
    input_population = sum(population), retained_population = sum(population[matched])),
    by = .(region_id, year)]
  stage04_require(stage04_finite(coverage$input_population) && all(coverage$retained_population > 0),
    "positive_matched_population_required")
  coverage[, population_coverage := retained_population / input_population]
  list(grid = grid[matched == TRUE], coverage = coverage)
}

exposure_summarise <- function(data, group_keys) {
  data[, .(population = sum(population), exposure_mass = sum(population * concentration)), by = group_keys]
}

exposure_inequality <- function(grid, concentrations, config) {
  unit <- c("region_id", "grid_id")
  keys <- c(unit, "year")
  ranked <- exposure_matched_support(grid, concentrations, config$years, config$sources)
  cells <- ranked$grid
  direction <- if (config$rank_order == "low_to_high") 1 else -1
  cells[, score := direction * rank_value]
  # Also use the period's population for socioeconomic fractional ranks in the CI.
  cells[, fractional_rank := exposure_midrank(score, population), by = .(region_id, year)]
  if (config$rank_mode == "fixed") {
    fixed <- cells[, .(fixed_rank = data.table::uniqueN(rank_value) == 1L), by = unit]
    stage04_require(all(fixed$fixed_rank), "fixed_socioeconomic_rank_changed")
    reference <- cells[year == config$group_reference_year]
    reference[, group := exposure_group(score,
      if (config$group_basis == "population") population else rep(1, .N), config$group_count), by = region_id]
    cells <- merge(cells, reference[, c(unit, "group"), with = FALSE], by = unit)
  } else {
    cells[, group := exposure_group(score,
      if (config$group_basis == "population") population else rep(1, .N), config$group_count), by = .(region_id, year)]
  }
  assignments <- cells[, .(region_id, grid_id, year, population, rank_value, group, fractional_rank)]
  data <- merge(concentrations, assignments, by = keys)
  series <- c("region_id", "year", "source")
  total <- exposure_summarise(data, series)
  total[, population_weighted_exposure := exposure_mass / population]
  total <- merge(total, data[, .(
    concentration_index = exposure_concentration_index(concentration, population, fractional_rank),
    signed_exposure = any(concentration[population > 0] < 0)), by = series], by = series)
  denominator <- total[source %in% config$denominator_sources, .(
    edi_denominator = sum(population_weighted_exposure), denominator_signed = any(signed_exposure)),
    by = .(region_id, year)]
  groups <- data[, .(grid_count = .N, population = sum(population),
    exposure_mass = sum(population * concentration)), by = c(series, "group")]
  skeleton <- total[, .(group = seq_len(config$group_count)), by = series]
  groups <- merge(skeleton, groups, by = c(series, "group"), all.x = TRUE)
  groups[is.na(population), c("grid_count", "population", "exposure_mass") := list(0L, 0, 0)]
  groups[, population_weighted_exposure := NA_real_]
  groups[population > 0, population_weighted_exposure := exposure_mass / population]

  agreement <- merge(groups[, .(population_from_groups = sum(population),
    exposure_mass_from_groups = sum(exposure_mass)), by = series], total, by = series)
  stage04_require(stage04_finite(agreement$exposure_mass) &&
    all(abs(agreement$population_from_groups - agreement$population) <= 1e-10 * agreement$population) &&
    all(abs(agreement$exposure_mass_from_groups - agreement$exposure_mass) <=
      1e-10 * pmax(1, abs(agreement$exposure_mass))), "exposure_group_closure_failed")
  groups <- merge(groups, total[, .(region_id, year, source, signed_exposure,
    overall_exposure = population_weighted_exposure)], by = series)
  groups <- merge(groups, denominator, by = c("region_id", "year"))
  stage04_require(stage04_finite(groups$edi_denominator), "edi_denominator_nonfinite")
  groups[, absolute_gap := population_weighted_exposure - overall_exposure]
  groups[, edi := NA_real_]
  groups[edi_denominator > 0 & !denominator_signed & !signed_exposure, edi := absolute_gap / edi_denominator]
  stage04_require(all(is.finite(groups$absolute_gap[groups$population > 0])) &&
    all(is.finite(groups$edi[!is.na(groups$edi)])) &&
    all(is.finite(total$concentration_index[!is.na(total$concentration_index)])), "inequality_result_nonfinite")
  groups[, exposure_mass := NULL]
  total[, exposure_mass := NULL]
  list("group-exposure" = groups, "area-exposure" = total,
    "group-assignments" = assignments, "population-coverage" = ranked$coverage)
}

plot_exposure_gaps <- function(groups, path) {
  grDevices::cairo_pdf(path, width = 9, height = 5)
  on.exit(grDevices::dev.off())
  panels <- unique(groups[, .(region_id, source)])
  for (i in seq_len(nrow(panels))) {
    region <- panels$region_id[i]
    label <- panels$source[i]
    panel <- groups[region_id == region & source == label]
    years <- sort(unique(panel$year))
    counts <- sort(unique(panel$group))
    yrange <- range(c(0, panel$absolute_gap), na.rm = TRUE)
    if (diff(yrange) == 0) yrange <- yrange + c(-1, 1)
    graphics::plot(range(years) + c(-0.15, 0.15), yrange, type = "n", xaxt = "n",
      xlab = "Year", ylab = "Gap relative to the study area (ug/m3)", main = paste(region, label, sep = " / "))
    graphics::axis(1L, at = years)
    graphics::abline(h = 0, col = "grey55")
    colors <- grDevices::hcl.colors(length(counts), "Dark 3")
    for (g in seq_along(counts)) {
      values <- panel[group == counts[g]][order(year)]
      graphics::lines(values$year, values$absolute_gap, col = colors[g], type = "b", pch = 16)
    }
    graphics::legend("topright", legend = paste("Group", counts), col = colors, lty = 1L, pch = 16, cex = 0.75)
  }
}

run_exposure_inequality <- function(config, execute = FALSE) {
  fields <- c("project_root", "grid_csv", "exposure_csv", "output_dir", "years", "sources",
    "denominator_sources", "rank_indicator", "rank_unit", "rank_mode", "rank_order",
    "group_basis", "group_count", "group_reference_year")
  stage04_config(config, fields, list(schema_version = 1L, pollutant = "PM2.5",
    exposure_metric = "annual_mean", concentration_unit = "ug/m3", population_unit = "persons"))
  stage04_require(length(config$years) > 0L && stage04_years(config$years) &&
    !is.unsorted(config$years, strictly = TRUE), "years_required")
  stage04_require(length(config$sources) > 0L && stage04_text(config$sources) &&
    !anyDuplicated(config$sources) && length(config$denominator_sources) > 0L &&
    stage04_text(config$denominator_sources) && !anyDuplicated(config$denominator_sources) &&
    all(config$denominator_sources %in% config$sources), "explicit_source_lists_required")
  modes <- list(rank_mode = c("fixed", "year_specific"), rank_order = c("low_to_high", "high_to_low"),
    group_basis = c("grid_count", "population"))
  for (field in names(modes)) {
    stage04_require(length(config[[field]]) == 1L && config[[field]] %in% modes[[field]], paste0(field, "_invalid"))
  }
  stage04_require(length(config$group_count) == 1L && stage04_years(config$group_count) &&
    config$group_count >= 2 && config$group_count <= 10, "group_count_invalid")
  stage04_require(if (config$rank_mode == "fixed") length(config$group_reference_year) == 1L &&
    config$group_reference_year %in% config$years else is.null(config$group_reference_year),
    "group_reference_year_invalid")
  for (key in c("rank_indicator", "rank_unit")) {
    stage04_require(length(config[[key]]) == 1L && stage04_text(config[[key]]), paste0(key, "_invalid"))
  }
  stage04_require(capabilities("cairo"), "pdf_cairo_support_required")
  paths <- stage04_paths(config, c("grid_csv", "exposure_csv"))
  if (!execute) return(stage04_plan())

  unit <- c("region_id", "grid_id")
  keys <- c(unit, "year")
  grid <- stage04_frame(stage04_csv(paths$grid_csv, unit), c(keys, "population", "rank_value"), keys, "grid")
  exposure <- stage04_frame(stage04_csv(paths$exposure_csv, c(unit, "source")),
    c(keys, "source", "concentration"), c(keys, "source"), "exposure")
  for (table in list(grid, exposure)) {
    stage04_require(stage04_text(table$region_id) && stage04_text(table$grid_id) &&
      stage04_years(table$year) && all(table$year %in% config$years), "grid_identity_or_year_invalid")
  }
  stage04_require(stage04_finite(grid$population) && all(grid$population >= 0) &&
    stage04_finite(grid$rank_value[!is.na(grid$rank_value)]), "population_or_rank_invalid")
  stage04_require(stage04_text(exposure$source) && all(exposure$source %in% config$sources) &&
    stage04_finite(exposure$concentration[!is.na(exposure$concentration)]), "source_or_concentration_invalid")
  tables <- exposure_inequality(grid, exposure, config)
  stage04_publish(paths$output_dir, tables, list(
    analysis = "pm25_exposure_inequality", years = config$years, sources = as.list(config$sources),
    denominator_sources = as.list(config$denominator_sources), rank_mode = config$rank_mode,
    rank_indicator = config$rank_indicator, rank_unit = config$rank_unit, rank_order = config$rank_order,
    group_basis = config$group_basis, group_count = config$group_count,
    group_reference_year = config$group_reference_year, support = "common_across_years_and_sources",
    empty_group_rows = sum(tables[["group-exposure"]]$population == 0)),
    plot = function(path) plot_exposure_gaps(tables[["group-exposure"]], path))
}

if (sys.nframe() == 0L) {
  entry <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1L])
  scripts <- dirname(normalizePath(entry))
  source(file.path(scripts, "..", "..", "_shared", "prepared_analysis.R"), local = TRUE)
  stage04_cli(run_exposure_inequality, character())
}
