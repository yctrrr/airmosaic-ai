// Each example is a runnable script, also available for editing and export.
const illustration = {
  peaks(rows, Plot) {
    // Use monthly test results. Highlight the largest RMSE in each of two model series.
    const data = rows.filter((d) => ["random_forest", "mlp"].includes(d.key))
    const peaks = [...new Set(data.map((d) => d.key))].map((key) =>
      data.filter((d) => d.key === key).reduce((a, b) => (a.rmse > b.rmse ? a : b)),
    )
    Plot.plot({
      title: "随机森林与多层感知机的逐月 PM2.5 预测误差",
      x: { label: "月份", ticks: 12 },
      y: { label: "RMSE (μg/m³)", nice: true, grid: true },
      marginTop: 65,
      marginRight: 78,
      marks: [
        Plot.line(data, { x: "month", y: "rmse", stroke: "model" }),
        Plot.dot(data, {
          x: "month",
          y: "rmse",
          fill: "model",
          r: 4,
          title: (d) => d.model + " · " + d.month + " 月 · " + d.rmse.toFixed(3),
        }),
        Plot.dot(peaks, { x: "month", y: "rmse", r: 8, stroke: "model", fill: "none", strokeWidth: 2 }),
        Plot.text(peaks.slice(0, 1), {
          x: "month",
          y: "rmse",
          text: (d) => d.rmse.toFixed(2),
          textAnchor: "start",
          dx: 13,
          dy: -23,
          fill: "model",
        }),
        Plot.text(peaks.slice(1), {
          x: "month",
          y: "rmse",
          text: (d) => d.rmse.toFixed(2),
          textAnchor: "start",
          dx: 13,
          dy: -4,
          fill: "model",
        }),
      ],
    })
  },
  performance(rows, Plot) {
    const data = rows.slice().sort((a, b) => a.rmse - b.rmse)
    const names = data.map((d) => d.model)
    Plot.plot({
      title: "各模型的 PM2.5 预测误差",
      x: { label: "RMSE (μg/m³)", grid: true, zero: true, nice: true, ticks: 6 },
      y: { domain: names, padding: 0.42 },
      marginLeft: 168,
      marginRight: 74,
      marginTop: 12,
      height: 400,
      marks: [
        Plot.barX(data, {
          x: "rmse",
          y: "model",
          fill: "#6488de",
          title: (d) => d.model + " · " + d.rmse.toFixed(3),
        }),
        Plot.barX(data.slice(0, 1), {
          x: "rmse",
          y: "model",
          fill: "#264fb7",
          title: (d) => d.model + " · " + d.rmse.toFixed(3),
        }),
        Plot.text(data, {
          x: "rmse",
          y: "model",
          text: (d) => d.rmse.toFixed(3),
          textAnchor: "start",
          dx: 9,
        }),
      ],
    })
  },
  monthly(rows, Plot) {
    const data = rows.filter((d) => d.key === "random_forest")
    const series = data.flatMap((d) => [
      { month: d.month, value: d.obs, series: "观测" },
      { month: d.month, value: d.pred, series: "随机森林预测" },
    ])
    Plot.plot({
      title: "逐月 PM2.5 观测与预测",
      x: { label: "月份", ticks: 12 },
      y: { label: "PM2.5 (μg/m³)", grid: true, nice: true },
      marks: [
        Plot.line(series, { x: "month", y: "value", stroke: "series" }),
        Plot.dot(series, {
          x: "month",
          y: "value",
          fill: "series",
          title: (d) => d.month + " 月 · " + d.series + " " + d.value.toFixed(2),
        }),
      ],
    })
  },
  heat(rows, Plot) {
    Plot.plot({
      title: "各模型的逐月预测误差",
      x: { label: "月份", type: "band", domain: Array.from({ length: 12 }, (_, i) => i + 1) },
      y: { domain: [...new Set(rows.map((d) => d.model))] },
      color: { type: "linear", scheme: "Blues", label: "RMSE (μg/m³)" },
      marginLeft: 168,
      marginTop: 15,
      height: 370,
      marks: [
        Plot.cell(rows, {
          x: "month",
          y: "model",
          fill: "rmse",
          inset: 1.4,
          title: (d) => d.model + " · " + d.month + " 月 · " + d.rmse.toFixed(3),
        }),
      ],
    })
  },
  grid(rows, Plot) {
    Plot.plot({
      title: "人均 GDP 空间分布",
      x: { axis: null },
      y: { axis: null, reverse: true },
      color: { type: "linear", scheme: "RdYlBu", label: "元 / 人" },
      marginLeft: 32,
      marginRight: 32,
      marginTop: 16,
      marginBottom: 24,
      height: 448,
      marks: [
        Plot.cell(rows, {
          x: "col",
          y: "row",
          fill: "gdp",
          title: (d) => "虚拟县 " + d.county + " · " + d.gdp.toFixed(2) + " 元/人",
        }),
      ],
    })
  },
  counties(rows, Plot) {
    const data = [...new Set(rows.map((d) => d.county))].sort().map((c) => {
      const values = rows.filter((d) => d.county === c).map((d) => d.gdp)
      return { county: "县 " + c, mean: values.reduce((a, b) => a + b, 0) / values.length }
    })
    Plot.plot({
      title: "各县人均 GDP 格点均值",
      x: { domain: data.map((d) => d.county) },
      y: { label: "人均 GDP (元/人)", grid: true, zero: true, nice: true },
      marks: [
        Plot.barY(data, {
          x: "county",
          y: "mean",
          fill: "#537adb",
          inset: 9,
          title: (d) => d.county + " · " + d.mean.toFixed(2),
        }),
      ],
    })
  },
  spread(rows, Plot) {
    const data = rows.map((d) => ({ county: "县 " + d.county, gdp: d.gdp }))
    Plot.plot({
      title: "各县人均 GDP 格点分布",
      x: { label: "人均 GDP (元/人)", grid: true, nice: true },
      y: { type: "band" },
      marks: [Plot.boxX(data, { x: "gdp", y: "county", fill: "#b1c9ff", stroke: "#3458a9" })],
    })
  },
  generic(rows, Plot) {
    const fields = Object.keys(rows[0])
    const key = fields[0]
    const value = fields.slice(1).find((k) => rows.some((d) => typeof d[k] === "number"))
    if (!value) throw Error("请指定数值列")
    Plot.plot({
      title: key + "与" + value,
      x: { label: key },
      y: { label: value, grid: true },
      marks: [
        Plot.dot(rows, {
          x: key,
          y: value,
          fill: "#335dcc",
          title: (d) => String(d[key]) + " · " + d[value],
        }),
      ],
    })
  },
}
const recipeCode = (name) => {
  const raw = illustration[name].toString()
  return raw
    .slice(raw.indexOf("{") + 1, raw.lastIndexOf("}"))
    .replace(/^    /gm, "")
    .trim()
}
function tableChoices() {
  if (project === "air") return { models: "模型评价表", months: "各模型逐月观测与预测" }
  return Object.fromEntries(
    payload.grids
      .slice()
      .reverse()
      .map((g) => ["grid" + g.year, g.year + " 年人均 GDP 格点"]),
  )
}
function sourceTable(key, raw) {
  if (key === "csv") return tableInput(raw)
  if (!Object.hasOwn(tableChoices(), key)) throw Error("该数据源不属于当前项目")
  if (key === "models")
    return payload.models.map(({ model, n, rmse, mae, r2 }) => ({
      model: airNames[model] || model,
      key: model,
      n,
      rmse,
      mae,
      r2,
    }))
  if (key === "months")
    return payload.models.flatMap((m) =>
      m.months.map(({ month, n, obs, pred, rmse, mae, r2 }) => ({
        model: airNames[m.model] || m.model,
        key: m.model,
        month,
        n,
        obs,
        pred,
        rmse,
        mae,
        r2,
      })),
    )
  const g = payload.grids.find((g) => "grid" + g.year === key)
  return g.values.map((gdp, i) => ({
    year: g.year,
    row: 1 + Math.floor(i / g.width),
    col: 1 + (i % g.width),
    county: g.zone[i],
    gdp,
  }))
}
const sourcePath = (key) =>
  key === "csv"
    ? "result/charts.json"
    : key.startsWith("grid")
      ? "result/grid_" + key.slice(4) + ".json"
      : "result/model_metrics.json"
const sourceLabel = (key, filename) => (key === "csv" ? filename || "导入表格" : tableChoices()[key])
function sourceCaption(f) {
  if (f.source === "csv")
    return (f.filename || "导入表格") + "　·　" + fmt(tableInput(f.raw).length, 0) + " 行"
  if (project === "gdp") {
    const grid = payload.grids.find((g) => "grid" + g.year === f.source)
    return (
      grid.year +
      " 年　·　" +
      (grid.synthetic ? "XGBoost 合成算例　·　8 个虚拟县" : "本机 GDP 项目") +
      "，" +
      grid.values.length +
      " 个格点"
    )
  }
  return (payload.caption || "合成站点样本") + "　·　" + fmt(payload.models[0].n, 0) + " 个站点日"
}
function starter(name, source) {
  const Plot = plotLibrary()
  illustration[name](sourceTable(source), Plot)
  return {
    id: "example-" + name,
    title: Plot.result().title,
    kind: "script",
    custom: true,
    source,
    code: recipeCode(name),
  }
}
let originals = null
function defaultCharts() {
  if (!originals)
    originals =
      project === "air"
        ? [preset(), starter("monthly", "months"), starter("heat", "months")]
        : [preset(), starter("counties", "grid2023"), starter("spread", "grid2023")]
  return originals
}
function barScript(f) {
  return recipeCode("performance")
    .replace('"各模型的 PM2.5 预测误差"', JSON.stringify(displayTitle(f)))
    .replaceAll("rmse", f.metric)
    .replaceAll("RMSE (μg/m³)", f.metric === "r2" ? "R²" : metrics[f.metric] + " (μg/m³)")
    .replace("a.r2 - b.r2", "b.r2 - a.r2")
}
function scriptFor(f) {
  if (f.kind === "script")
    return { code: f.code, source: f.source, raw: f.raw, filename: f.filename, request: f.request }
  if (f.custom) {
    const raw = toCSV(namesFor(f), chartRows(f))
    return { code: recipeCode("generic"), source: "csv", raw, filename: f.title }
  }
  if (project === "gdp")
    return { code: recipeCode(f.kind === "map" ? "grid" : "counties"), source: "grid" + gridFor(f).year }
  if (f.kind === "line") {
    const key = payload.models.find((m) => m.model === f.model)?.model || payload.models[0].model
    return {
      code:
        "const data=rows.filter(d=>d.key===" +
        JSON.stringify(key) +
        ")\nPlot.plot({title:" +
        JSON.stringify(f.title) +
        ',x:{label:"月份"},y:{label:"' +
        namesFor(f)[1] +
        '",grid:true},marks:[Plot.line(data,{x:"month",y:"' +
        f.metric +
        '"})]})',
      source: "months",
    }
  }
  return { code: barScript(f), source: "models" }
}
const plotCache = new Map()
function cachedPlot(f, mini) {
  const key = JSON.stringify([f.source, f.code, f.raw])
  let record = plotCache.get(key)
  if (!record) {
    const rows = sourceTable(f.source, f.raw)
    const known = Object.keys(illustration).find((n) => recipeCode(n) === f.code)
    if (known) {
      const Plot = plotLibrary()
      illustration[known](rows, Plot)
      record = { spec: Plot.result() }
    } else {
      record = {}
      // Do not interpret a project file in the page. Queue only one VM per drawing.
      const pending = queueDrawing(f.code, rows)
      pending
        .then(
          (spec) => {
            record.spec = spec
          },
          (err) => {
            record.error = err.message
          },
        )
        .finally(() => {
          if (view === "results" && plotCache.get(key) === record) refreshFigures()
        })
    }
    plotCache.set(key, record)
  }
  if (record.error) throw Error(record.error)
  if (!record.spec) return '<span class="rendering">正在绘图…</span>'
  return drawSpec({ ...record.spec, title: f.title }, mini)
}
let drawingQueue = Promise.resolve()
function queueDrawing(code, rows) {
  const next = drawingQueue.then(() => runDrawing(code, rows))
  drawingQueue = next.catch(() => {})
  return next
}
