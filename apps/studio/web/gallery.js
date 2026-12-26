matchMedia('(max-width:720px)').addEventListener('change', () => {
  if (db && view === 'results') refreshFigures()
})
function figuresMenu() {
  const rows = charts()
  return (
    '<aside class="catalog"><div class="catalogTitle"><h2>图表目录</h2><span>' +
    rows.length +
    ' 张</span></div><div class="film">' +
    rows
      .map((f, i) =>
        button(
          '<span class="thumbnail" aria-hidden="true"></span><span class="miniTitle">' +
            esc(displayTitle(f)) +
            '</span>',
          'chart',
          i === chartIndex ? 'picked' : '',
          i,
          'aria-current="' + (i === chartIndex) + '"',
        ),
      )
      .join('') +
    '</div></aside>'
  )
}
function displayTitle(f) {
  if (
    !f.custom &&
    f.id === 'model' &&
    ['模型测试集表现', '各模型的 PM2.5 预测误差'].includes(f.title) &&
    f.kind === 'bar'
  )
    return f.metric === 'r2' ? '各模型的 PM2.5 预测决定系数' : '各模型的 PM2.5 预测误差'
  return f.title
}
function chartsView() {
  const f = charts()[chartIndex]
  const knobs = f.custom
    ? ''
    : project === 'gdp'
      ? select(
          'year',
          Object.fromEntries(payload.grids.map((g) => [g.year, g.year + ' 年'])),
          gridFor(f).year,
          '图层年份',
        )
      : select('metric', metrics, f.metric, '评价指标')
  return (
    title(
      '结果展示',
      button('手动添加', 'new-chart') + button(icon('sparkles', 16) + 'AI 制图', 'draw-new', 'primary'),
    ) +
    '<div class="resultsLayout"><section class="card chart"><div class="figureHead"><div class="figureName"><h2>' +
    esc(displayTitle(f)) +
    '</h2>' +
    mini('pencil', '编辑图表', 'edit-chart') +
    '</div><div class="tools">' +
    knobs +
    mini('scan', '放大查看', 'draw-full') +
    '</div></div>' +
    '<p class="hint">' +
    esc(caption(f)) +
    '</p><div class="viz"></div>' +
    '<div class="row foot"><div class="sourceRow">' +
    icon('database', 15) +
    (f.source === 'csv'
      ? button(esc(f.filename || '导入表格'), 'draw-data', 'filelink')
      : fileLink(dataSource(f))) +
    '</div>' +
    '<div class="tools">' +
    button('制图脚本', 'draw-edit', 'quiet') +
    button('提问', 'question', 'quiet') +
    button(icon('download', 15) + '导出', 'chart-export') +
    '</div></div></section>' +
    figuresMenu() +
    '</div>'
  )
}
function scene(f, mini = false) {
  if (f.kind === 'script') return cachedPlot(f, mini)
  if (!f.custom && project === 'air' && f.kind === 'bar') {
    const rows = sourceTable('models'),
      Plot = plotLibrary()
    // Same expression as the editable script, with the selected evaluation metric.
    illustration.performance(
      rows.map((d) => ({ ...d, rmse: d[f.metric] })),
      Plot,
    )
    const spec = Plot.result()
    spec.title = displayTitle(f)
    spec.x.label = namesFor(f)[1]
    if (f.metric === 'r2') {
      spec.y.domain.reverse()
      const [bars, top] = spec.marks
      top.data = [bars.data.at(-1)]
    }
    return drawSpec(spec, mini)
  }
  if (mini && f.kind === 'map') {
    const g =
      payload.grids.find((g) => g.year === ((charts()[chartIndex] === f && displayYear) || f.year)) ||
      payload.grids[0]
    const lo = Math.min(...g.values),
      span = Math.max(...g.values) - lo || 1
    return (
      '<svg viewBox="0 0 ' +
      g.width +
      ' ' +
      g.height +
      '">' +
      g.values
        .map(
          (v, i) =>
            '<rect x="' +
            (i % g.width) +
            '" y="' +
            Math.floor(i / g.width) +
            '" width="1.04" height="1.04" fill="' +
            colors[Math.round(((v - lo) / span) * 7)] +
            '"/>',
        )
        .join('') +
      '</svg>'
    )
  }
  if (mini && f.kind === 'table') return '<span class="tinyTable"></span>'
  return plot(f)
}
function refreshFigures() {
  const list = charts(),
    f = list[chartIndex]
  const main = document.querySelector('.chart .viz')
  if (view !== 'results' || !main) return
  function paint(target, item, small) {
    try {
      target.innerHTML = scene(item, small)
      const svg = target.querySelector('svg')
      if (svg) {
        if (small) {
          svg.removeAttribute('id')
          svg.querySelectorAll('[data-tip]').forEach((n) => n.removeAttribute('data-tip'))
          svg.querySelectorAll('text').forEach((n) => n.remove())
        } else {
          svg.id = 'figure'
          svg.setAttribute('role', 'img')
          svg.setAttribute('aria-label', displayTitle(item))
        }
      }
      typography.apply(target)
    } catch (e) {
      target.textContent = small ? '待检查' : '制图未完成 · ' + e.message
    }
  }
  paint(main, f, false)
  document.querySelectorAll('.thumbnail').forEach((t, i) => paint(t, list[i], true))
  const active = document.querySelector('.film .picked')
  if (active) {
    const rail = active.parentNode
    if (active.offsetTop + active.offsetHeight > rail.clientHeight) rail.scrollTop = active.offsetTop - 10
    if (active.offsetLeft + active.offsetWidth > rail.clientWidth) rail.scrollLeft = active.offsetLeft - 10
  }
}
function expanded() {
  const f = charts()[chartIndex],
    node = document.querySelector('.chart .viz').cloneNode(true)
  if (node.querySelector('svg')) node.querySelector('svg').removeAttribute('id')
  modal(displayTitle(f), '<p class="hint">' + esc(caption(f)) + '</p>' + node.outerHTML, 'expanded')
}
function renamePlot() {
  const f = charts()[chartIndex]
  editing = chartIndex
  modal(
    '编辑图表',
    '<div class="form"><label>图表标题<input id="figTitle" maxlength="100" value="' +
      esc(f.title) +
      '"></label><div class="tools end">' +
      (charts().length > 1 ? button('删除图表', 'drop-chart', 'danger') : '') +
      button('修改脚本', 'draw-edit') +
      button('保存标题', 'draw-rename', 'primary') +
      '</div></div>',
  )
}
function toCSV(headers, values) {
  const quote = (v) =>
    '"' +
    (typeof v === 'string' && /^\s*[=+@-]/.test(v) ? "'" : '') +
    String(v ?? '').replaceAll('"', '""') +
    '"'
  return [headers, ...values].map((row) => row.map(quote).join(',')).join('\r\n')
}
function withTitle(node, title, note) {
  const svg = node.cloneNode(true)
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const [left, y, w, h] = svg.getAttribute('viewBox').split(/\s+/).map(Number)
  const wrap = (s, len) => {
    const lines = ['']
    let n = 0
    for (const ch of s) {
      const l = ch.charCodeAt(0) < 128 ? 0.6 : 1
      if (n + l > len) {
        lines.push('')
        n = 0
      }
      lines[lines.length - 1] += ch
      n += l
    }
    return lines
  }
  const titles = wrap(title, Math.floor((w - 60) / 21)),
    notes = wrap(note, Math.floor((w - 60) / 15))
  const pad = titles.length * 30 + notes.length * 22 + 32
  svg.setAttribute('viewBox', [left, y - pad, w, h + pad].join(' '))
  svg.setAttribute('width', w)
  svg.setAttribute('height', h + pad)
  svg.prepend(svgNode('rect', { x: left, y: y - pad, width: w, height: h + pad, fill: 'white' }))
  const g = svgNode('g', {
    'text-anchor': 'start',
    'font-family': 'Microsoft YaHei UI,Microsoft YaHei,PingFang SC,Noto Sans CJK SC,Arial,sans-serif',
  })
  let line = y - pad + 35
  for (const t of titles) {
    g.append(svgNode('text', { x: 26, y: line, 'font-size': 21, 'font-weight': 600, fill: '#1d293f' }, t))
    line += 30
  }
  for (const t of notes) {
    g.append(svgNode('text', { x: 26, y: line, 'font-size': 15, fill: '#53647d' }, t))
    line += 22
  }
  svg.append(g)
  typography.apply(svg)
  return new XMLSerializer().serializeToString(svg)
}
function exportOptions() {
  const f = charts()[chartIndex]
  modal(
    '导出图表',
    '<div class="form"><h2>' +
      esc(displayTitle(f)) +
      '</h2><div class="tools">' +
      ($('figure') ? button('矢量图 SVG', 'svg', 'primary') + button('高清图 PNG', 'draw-png') : '') +
      button('数据表 CSV', 'csv') +
      (f.kind === 'script' ? button('制图脚本 JS', 'draw-download') : '') +
      '</div></div>',
  )
}
async function exportChart(type) {
  const f = charts()[chartIndex],
    name = displayTitle(f)
      .replace(/[\\/:*?"<>|]/g, '-')
      .slice(0, 75)
  if (type === 'csv') download(name + '.csv', '\ufeff' + toCSV(namesFor(f), chartRows(f)), 'text/csv')
  else if (type === 'js') download(name + '.plot.js', f.code, 'text/javascript')
  else {
    const text = withTitle($('figure'), displayTitle(f), caption(f))
    if (type === 'svg') download(name + '.svg', text, 'image/svg+xml')
    else {
      const img = new Image()
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text)
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth * 3
      canvas.height = img.naturalHeight * 3
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw Error('导出失败，请改用 SVG')
      download(name + '.png', blob)
    }
  }
  closeModal()
}
