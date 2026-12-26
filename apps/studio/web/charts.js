let chartIndex = 0,
  editing = -1,
  displayYear = 0
const resetCharts = () => {
  chartIndex = 0
  editing = -1
  displayYear = 0
  originals = null
  plotCache.clear()
}
const airNames = {
  linear_regression: '线性回归',
  decision_tree: '决策树',
  random_forest: '随机森林',
  histogram_gradient_boosting: '直方图梯度提升',
  mlp: '多层感知机',
  numerical_tabular_transformer: '表格 Transformer',
}
const metrics = { rmse: 'RMSE', mae: 'MAE', r2: 'R²' }
const preset = () =>
  project === 'gdp'
    ? { id: 'map', title: '人均 GDP 空间分布', kind: 'map', year: 2023, unit: '元 / 人' }
    : { id: 'model', title: '各模型的 PM2.5 预测误差', kind: 'bar', metric: 'rmse' }
const charts = () => (db.figures.length ? db.figures : defaultCharts())
const gridFor = (f) => payload.grids.find((g) => g.year === (displayYear || f.year)) || payload.grids[0]
const colors = ['#273885', '#4b68ba', '#829dd8', '#c4d5ed', '#f4e4cc', '#f6b465', '#d86a38', '#972c37']
const dataSource = (f) =>
  f.kind === 'script'
    ? sourcePath(f.source)
    : f.custom
      ? 'result/charts.json'
      : project === 'gdp'
        ? 'result/grid_' + gridFor(f).year + '.json'
        : 'result/model_metrics.json'
function chartRows(f) {
  if (f.kind === 'script') return sourceTable(f.source, f.raw).map((r) => Object.values(r))
  if (f.custom) return f.data
  if (project === 'gdp') {
    const g = gridFor(f)
    if (f.kind === 'map' || f.kind === 'table')
      return g.values.map((v, i) => [Math.floor(i / g.width) + 1, (i % g.width) + 1, g.zone[i], v])
    return Array.from(new Set(g.zone))
      .sort()
      .map((z) => {
        const list = g.values.filter((_, i) => g.zone[i] === z)
        return ['县 ' + z, list.reduce((x, y) => x + y, 0) / list.length]
      })
  }
  if (f.kind === 'line')
    return (payload.models.find((m) => m.model === f.model) || payload.models[0]).months.map((x) => [
      x.month + ' 月',
      x[f.metric],
    ])
  return payload.models.map((m) => [airNames[m.model] || m.model, m[f.metric]])
}
const namesFor = (f) =>
  f.kind === 'script'
    ? Object.keys(sourceTable(f.source, f.raw)[0])
    : f.custom
      ? ['类别', f.unit || '数值']
      : project === 'gdp'
        ? ['map', 'table'].includes(f.kind)
          ? ['行', '列', '虚拟县', '元/人']
          : ['虚拟县', '格点均值 (元/人)']
        : [f.kind === 'line' ? '月份' : '模型', metrics[f.metric] + (f.metric === 'r2' ? '' : ' (μg/m³)')]
function svgOpen(title, height = 406) {
  return `<svg id="figure" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 ${height}" font-family="Microsoft YaHei UI, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, Arial, sans-serif" font-size="14" fill="#47536b" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><rect width="920" height="${height}" fill="white"/>`
}
function mapChart(f) {
  const g = gridFor(f),
    all = payload.grids.flatMap((v) => v.values),
    lo = Math.floor(Math.min(...all) / 100) * 100,
    hi = Math.ceil(Math.max(...all) / 100) * 100
  const p = 17,
    w = g.width,
    h = g.height,
    x0 = (920 - p * w) / 2,
    y0 = 22
  let grid = '',
    bounds = ''
  g.values.forEach((v, i) => {
    const c = i % w,
      r = Math.floor(i / w),
      x = x0 + c * p,
      y = y0 + r * p,
      z = g.zone[i],
      t = ((v - lo) / (hi - lo)) * (colors.length - 1)
    const j = Math.min(colors.length - 2, Math.floor(t))
    const rgb = [1, 3, 5].map((q) =>
      Math.round(
        parseInt(colors[j].slice(q, q + 2), 16) * (1 - t + j) +
          parseInt(colors[j + 1].slice(q, q + 2), 16) * (t - j),
      ),
    )
    grid += `<rect x="${x}" y="${y}" width="${p + 0.2}" height="${p + 0.2}" fill="rgb(${rgb.join(',')})" data-tip="虚拟县 ${z} · 行 ${r + 1} 列 ${c + 1} | ${fmt(v)} 元/人"/>`
    if (c && g.zone[i - 1] !== z) bounds += `M${x} ${y}v${p}`
    if (r && g.zone[i - w] !== z) bounds += `M${x} ${y}h${p}`
  })
  return (
    svgOpen(f.title, 435) +
    `<defs><linearGradient id="ramp">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>
 <g shape-rendering="crispEdges">${grid}</g><path d="${bounds}" stroke="white" stroke-width="1.8" fill="none" pointer-events="none"/>
 <text x="${x0}" y="401">元 / 人</text><rect x="270" y="390" width="440" height="11" fill="url(#ramp)"/>
 ${[0, 0.25, 0.5, 0.75, 1].map((t) => `<text x="${270 + t * 440}" y="422" text-anchor="middle">${fmt(lo + (hi - lo) * t, 0)}</text>`).join('')}<text x="800" y="401" text-anchor="end">${g.year} 年</text></svg>`
  )
}
function plot(f) {
  const data = chartRows(f),
    cols = namesFor(f)
  if (f.kind === 'map') return mapChart(f)
  if (f.kind === 'table')
    return `<div class="table"><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${data.map((row) => `<tr>${row.map((v, i) => `<td>${i === row.length - 1 ? fmt(v, project === 'air' ? 4 : 2) : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  const vs = data.map((r) => r[1]),
    lo = Math.min(0, ...vs),
    hi = Math.max(0, ...vs),
    span = hi - lo || 1
  const y = (v) => 338 - ((v - lo) / span) * 280,
    x = (i) => 85 + ((i + 0.5) * 810) / data.length
  const width = Math.min(70, 555 / data.length),
    line = f.kind === 'line'
  let svg = svgOpen(f.title) + `<text x="30" y="25">${esc(cols.at(-1))}</text>`
  for (let j = 0; j <= 4; j++) {
    const v = lo + (span * j) / 4
    svg += `<path d="M85 ${y(v)}h810" stroke="#e5e9f0"/><text x="74" y="${y(v) + 5}" text-anchor="end">${fmt(v, span > 100 ? 0 : 2)}</text>`
  }
  if (line)
    svg += `<polyline stroke="#355ed9" stroke-width="3" fill="none" points="${data.map((r, i) => x(i) + ',' + y(r[1])).join(' ')}"/>`
  data.forEach(([name, v], i) => {
    const tip = esc(name + ' · ' + fmt(v, 4))
    svg += line
      ? `<circle data-tip="${tip}" cx="${x(i)}" cy="${y(v)}" r="5" fill="#355ed9"/>`
      : `<rect data-tip="${tip}" x="${x(i) - width / 2}" width="${width}" y="${Math.min(y(v), y(0))}" height="${Math.abs(y(v) - y(0))}" rx="3" fill="#5276d9"/>`
    if (data.length <= 12)
      svg += `<text x="${x(i)}" y="${y(v) - 11}" text-anchor="middle">${fmt(v, span > 100 ? 0 : 3)}</text>`
    if (i % Math.ceil(data.length / 12) === 0)
      svg += `<text text-anchor="middle" x="${x(i)}" y="372">${esc(String(name).slice(0, data.length > 8 ? 5 : 12))}</text>`
  })
  return svg + '</svg>'
}
function caption(f) {
  if (f.kind === 'script') return sourceCaption(f)
  if (f.custom) return f.note || '自定义数据'
  if (project === 'gdp')
    return `${gridFor(f).synthetic ? 'XGBoost 合成算例　·　2 个虚拟省，8 个县' : '本机 GDP 项目'}　·　${gridFor(f).resolution}°　·　${['map', 'table'].includes(f.kind) ? '800 个格点' : '县内格点算术平均'}`
  const model = payload.models.find((m) => m.model === f.model) || payload.models[0]
  return (
    (payload.caption || '合成站点样本') +
    '　·　' +
    fmt(model.n, 0) +
    ' 个站点日' +
    (f.kind === 'line' ? '　·　' + (airNames[model.model] || model.model) : '')
  )
}
function chartConfig(i) {
  editing = i
  const f = i < 0 ? { ...preset(), title: '' } : charts()[i]
  const kinds = {
    ...(project === 'gdp' ? { map: '网格地图' } : {}),
    bar: '柱状图',
    line: '折线图',
    table: '数据表',
  }
  modal(
    i < 0 ? '添加图表' : '编辑图表',
    `<div class="form">
 <label>图表标题<input id="figTitle" maxlength="70" value="${esc(f.title)}" placeholder="输入图表标题"></label>
 <div class="tools"><label>数据来源 ${select('sourceKind', { project: project === 'gdp' ? '网格人均 GDP' : '测试集指标', custom: '粘贴两列数据' }, f.custom ? 'custom' : 'project', '数据来源')}</label>
 <label>展示方式 ${select('kind', kinds, f.kind, '展示方式')}</label></div>
 <div id="projectOptions">${project === 'gdp' ? select('defYear', Object.fromEntries(payload.grids.map((g) => [g.year, g.year + ' 年'])), gridFor(f).year, '默认年份') : select('defMetric', metrics, f.metric, '评价指标') + select('defModel', Object.fromEntries(payload.models.map((m) => [m.model, airNames[m.model] || m.model])), f.model, '折线图模型')}</div>
 <div id="customData">${field('raw', '类别与数值，每行一项，用制表符或逗号隔开', f.data?.map((t) => t.join('\t')).join('\n'), 'A,12\nB,18', 5)}
 <label>单位<input id="unit" maxlength="28" value="${esc(f.unit)}"></label><label>来源与口径<input id="note" maxlength="180" value="${esc(f.note)}"></label></div>
 <div class="tools end">${i >= 0 && charts().length > 1 ? button('删除图表', 'drop-chart', 'danger') : ''}${button('保存图表', 'store-chart', 'primary')}</div></div>`,
  )
  toggleChart()
}
function toggleChart() {
  const custom = $('sourceKind').value === 'custom'
  $('customData').hidden = !custom
  $('projectOptions').hidden = custom
  if (project === 'gdp') {
    $('kind').options[0].disabled = custom
    if (custom && $('kind').value === 'map') $('kind').value = 'bar'
  } else $('defModel').hidden = $('kind').value !== 'line'
}
function storeChart() {
  const f = {
    id: editing < 0 ? uid() : charts()[editing].id,
    title: $('figTitle').value.trim(),
    kind: $('kind').value,
    custom: $('sourceKind').value === 'custom',
  }
  if (!f.title) return notice('请填写图表标题')
  if (f.custom) {
    f.unit = $('unit').value
    f.note = $('note').value
    f.data = $('raw')
      .value.trim()
      .split(/\r?\n/)
      .map((t) => {
        const parts = t.trim().split(/[，,\t]/)
        if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim() || !Number.isFinite(+parts[1]))
          throw Error('每行需要一个类别和一个有效数值')
        return [parts[0].trim(), +parts[1]]
      })
    if (f.data.length > 500) throw Error('自定义图表最多支持 500 行')
  } else if (project === 'gdp') f.year = +$('defYear').value
  else {
    f.model = $('defModel').value
    f.metric = $('defMetric').value
  }
  const list = charts().slice()
  chartIndex = editing < 0 ? list.length : editing
  list[chartIndex] = f
  db.figures = list
  displayYear = 0
  save('保存图表', f.title)
  closeModal()
  render()
}
document.addEventListener('pointermove', (e) => {
  const p = $('tip'),
    value = e.target.closest('[data-tip]')?.dataset.tip
  p.hidden = !value
  if (value) {
    p.textContent = value
    p.style.left = Math.max(6, Math.min(innerWidth - p.offsetWidth - 8, e.clientX + 15)) + 'px'
    p.style.top = Math.max(5, e.clientY - p.offsetHeight - 12) + 'px'
  }
})
