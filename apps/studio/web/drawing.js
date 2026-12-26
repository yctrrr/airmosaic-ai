// Only flat tables enter the interpreter. Its sole output is an inert set of marks.
function plotLibrary() {
  let result
  const Plot = {
    plot(options) {
      if (result) throw Error('每个脚本只生成一张图')
      result = options
    },
    result() {
      if (!result) throw Error('请调用 Plot.plot 生成图表')
      return result
    },
  }
  for (const type of 'barX barY line lineY lineX dot ruleX ruleY cell text areaY areaX rect rectY rectX tickX tickY boxX boxY link frame'.split(
    ' ',
  )) {
    Plot[type] = (data, options = {}) => {
      if (type === 'frame') return { type, data: [], options: data || {} }
      if (!Array.isArray(data)) throw Error('图层的第一个参数应为数据行数组')
      const opts = { ...options }
      const computed = Object.entries(opts).filter(([k, v]) => typeof v === 'function')
      if (computed.length) {
        data = data.map((row, i) => {
          const out = { ...row }
          for (const [key, fn] of computed) out['__' + key] = fn(row, i)
          return out
        })
        for (const [key] of computed) opts[key] = '__' + key
      }
      return { type, data, options: opts }
    }
  }
  return Plot
}
function runDrawing(code, rows) {
  return new Promise((resolve, reject) => {
    if (!code || code.length > 30000 || rows.length > 3000)
      throw Error('请使用 3 万字符以内的脚本和最多 3000 行数据')
    const url = URL.createObjectURL(new Blob([drawingWorkerSource], { type: 'text/javascript' }))
    const worker = new Worker(url)
    const finish = (error, spec) => {
      worker.terminate()
      URL.revokeObjectURL(url)
      clearTimeout(timer)
      error ? reject(Error(error)) : resolve(spec)
    }
    const timer = setTimeout(() => finish('脚本运行超时，请简化计算'), 6000)
    worker.onerror = () => finish('制图环境未能启动，请刷新重试')
    worker.onmessage = ({ data }) => finish(data.error, data.spec)
    worker.postMessage({ code, rows, library: plotLibrary.toString() })
  })
}
function tableInput(text) {
  if (!text || text.length > 180000) throw Error('请选择不超过 18 万字符的 CSV 或 TSV 表格')
  const clean = text.replace(/^\uFEFF/, '').trim()
  const a = (clean.split(/\r?\n/)[0].includes('\t') ? PlotEngine.tsvParseRows : PlotEngine.csvParseRows)(
    clean,
  )
  const heads = (a.shift() || []).map((x) => x.trim())
  if (
    heads.length < 2 ||
    heads.length > 32 ||
    new Set(heads).size !== heads.length ||
    heads.some((x) => !x || x.length > 70 || x in Object.prototype || x === 'prototype')
  )
    throw Error('首行需要 2 至 32 个不同的列名')
  if (!a.length || a.length > 3000) throw Error('请选择 1 至 3000 行数据')
  return a.map((line, i) => {
    if (line.length !== heads.length) throw Error('第 ' + (i + 2) + ' 行列数不正确')
    return Object.fromEntries(
      heads.map((k, j) => {
        const v = line[j].trim()
        return [
          k,
          v === ''
            ? null
            : /^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][-+]?\d+)?$/.test(v) && Number.isFinite(+v)
              ? +v
              : v,
        ]
      }),
    )
  })
}
const figureColors = [
  '#375fcc',
  '#d57833',
  '#8264bd',
  '#2494af',
  '#b9516b',
  '#54627c',
  '#b08437',
  '#5e8bd4',
]
const svgNode = (tag, attrs, label) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
  if (label != null) n.textContent = label
  return n
}
const allowedMarks = new Set(
  'barX barY line lineY lineX dot ruleX ruleY cell text areaY areaX rect rectY rectX tickX tickY boxX boxY link frame'.split(
    ' ',
  ),
)
const channels = new Set(
  'x x1 x2 y y1 y2 z fill stroke r text title fillOpacity strokeOpacity opacity'.split(' '),
)
const drawingOpts = new Set(
  'dx dy strokeWidth inset insetTop insetBottom insetLeft insetRight fontSize fontWeight textAnchor lineAnchor curve strokeDasharray rotate'.split(
    ' ',
  ),
)
const badField = (k) => k in Object.prototype || k === 'prototype'
const scalar = (x) =>
  x == null || typeof x === 'boolean' || (typeof x === 'string' && x.length <= 512) || Number.isFinite(x)
const unsafePaint = (x) => typeof x === 'string' && /url\s*\(|[<>{};\\]|[\x00-\x1f]/i.test(x)
function drawLayer({ type, data, options }, mini) {
  if (
    !allowedMarks.has(type) ||
    !Array.isArray(data) ||
    (!data.length && type !== 'frame') ||
    data.length > 3000
  )
    throw Error('图层不可用或数据为空')
  if (type === 'text' && data.length > (mini ? 0 : 240)) {
    if (mini) return null
    throw Error('文字标注最多 240 个，请先筛选')
  }
  const cols = new Set()
  for (const row of data) {
    if (scalar(row)) continue
    if (typeof row !== 'object' || Array.isArray(row)) throw Error('图层只接受一维数据表')
    for (const [k, v] of Object.entries(row)) {
      if (badField(k) || !scalar(v)) throw Error('请使用普通数值或短文本列')
      cols.add(k)
    }
  }
  const clean = {}
  for (const [k, v] of Object.entries(options)) {
    if (!channels.has(k) && !drawingOpts.has(k)) throw Error('不支持图层参数 ' + k)
    if (v == null) continue
    if (!scalar(v) || unsafePaint(v) || badField(String(v))) throw Error('请检查图层参数 ' + k)
    if (
      channels.has(k) &&
      typeof v === 'string' &&
      !cols.has(v) &&
      !(
        ['fill', 'stroke'].includes(k) &&
        (/^#[\da-f]{3,8}$/i.test(v) ||
          (/^(none|currentColor|[a-z]{3,20})$/i.test(v) && CSS.supports('color', v)) ||
          v === 'none')
      )
    )
      throw Error('找不到数据列 ' + v)
    if (['fill', 'stroke'].includes(k) && cols.has(v) && data.some((r) => unsafePaint(r?.[v])))
      throw Error('无效的色彩列')
    if (typeof v === 'number' && Math.abs(v) > 1e9) throw Error('图层参数超出范围')
    clean[k] = v
  }
  if (!('fill' in clean) && !('stroke' in clean)) {
    if (/^(line|link|tick|rule|frame)/.test(type))
      clean.stroke = type.startsWith('rule') || type === 'frame' ? '#ccd4e5' : figureColors[0]
    else clean.fill = type === 'text' ? '#233955' : figureColors[0]
  }
  if (type.startsWith('line')) clean.strokeWidth ??= 2.6
  if (type === 'dot') clean.r ??= 4.5
  if (mini) {
    delete clean.title
    if (type === 'dot') clean.r = 8
  }
  return type === 'frame' ? PlotEngine.frame(clean) : PlotEngine[type](data, clean)
}
function axisOptions(opts = {}, mini) {
  const a = { label: null, labelArrow: false, tickSize: 0, tickPadding: 10 }
  for (const [key, v] of Object.entries(opts)) {
    if (key === 'domain' && Array.isArray(v) && v.length <= 150 && v.every(scalar)) a.domain = v
    else if (key === 'ticks' && Number.isInteger(v) && v > 0 && v <= 60) a.ticks = v
    else if (key === 'ticks' && Array.isArray(v) && v.length <= 60 && v.every(scalar)) a.ticks = v
    else if (['grid', 'nice', 'reverse', 'zero'].includes(key) && typeof v === 'boolean') a[key] = v
    else if (key === 'label' && (v == null || (typeof v === 'string' && v.length < 90))) a[key] = v
    else if (key === 'axis' && [null, 'top', 'bottom', 'left', 'right'].includes(v)) a[key] = v
    else if (
      key === 'type' &&
      ['linear', 'log', 'pow', 'sqrt', 'band', 'point', 'ordinal', 'symlog'].includes(v)
    )
      a[key] = v
    else if (['padding', 'tickRotate'].includes(key) && Number.isFinite(v) && Math.abs(v) < 100) a[key] = v
    else if (key !== 'labelArrow') throw Error('请检查坐标轴参数 ' + key)
  }
  if (mini) Object.assign(a, { axis: null, grid: false, label: null })
  return a
}
function drawSpec(spec, mini = false) {
  if (
    !spec ||
    !Array.isArray(spec.marks) ||
    spec.marks.length < 1 ||
    spec.marks.length > 16 ||
    spec.marks.reduce((n, m) => n + (m?.data?.length || 0), 0) > 9000
  )
    throw Error('请提供 1 至 16 个图层，合计不超过 9000 行')
  if (!spec.title || typeof spec.title !== 'string' || !spec.title.trim() || spec.title.length > 100)
    throw Error('请在 Plot.plot 中填写简明的 title 图表标题')
  const marks = spec.marks.map((m) => drawLayer(m, mini)).filter(Boolean)
  const x = axisOptions(spec.x, mini),
    y = axisOptions(spec.y, mini),
    color = { range: figureColors }
  const c = spec.color || {}
  if (c.range) {
    if (
      !Array.isArray(c.range) ||
      c.range.length < 2 ||
      c.range.length > 32 ||
      !c.range.every((s) => typeof s === 'string' && /^#[\da-f]{6}$/i.test(s))
    )
      throw Error('请将配色写为六位十六进制色值')
    color.range = c.range
  }
  if (c.domain && Array.isArray(c.domain) && c.domain.length <= 32 && c.domain.every(scalar))
    color.domain = c.domain
  if (['linear', 'ordinal', 'sqrt', 'diverging'].includes(c.type)) color.type = c.type
  if (
    c.scheme &&
    ['blues', 'oranges', 'reds', 'purples', 'rdbu', 'rdylbu', 'inferno', 'magma', 'plasma'].includes(
      c.scheme.toLowerCase(),
    )
  ) {
    delete color.range
    color.scheme = c.scheme
  }
  const size = (v, d, l, h) => (Number.isFinite(v) ? Math.max(l, Math.min(h, v)) : d)
  const compact = !mini && innerWidth <= 720
  const width = compact ? 430 : 880
  const height = mini ? 430 : size(spec.height, 420, 260, 720)
  if (compact) {
    if (x.ticks === undefined && x.type !== 'band') x.ticks = 5
    if (y.ticks === undefined && y.type !== 'band') y.ticks = 5
  }
  const svg = PlotEngine.plot({
    width,
    height,
    x,
    y,
    color,
    marks,
    marginLeft: mini ? 8 : size(spec.marginLeft, compact ? 64 : 85, 32, compact ? 145 : 280),
    marginRight: mini ? 8 : size(spec.marginRight, compact ? 24 : 44, 12, compact ? 65 : 200),
    marginTop: mini ? 12 : size(spec.marginTop, 45, 16, 135),
    marginBottom: mini ? 12 : size(spec.marginBottom, 62, 24, 160),
    style: {
      textAnchor: 'middle',
      fontFamily: 'Microsoft YaHei UI, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, Arial, sans-serif',
      fontSize: '16px',
      background: 'white',
      color: '#4c5e7a',
    },
    ariaLabel: spec.title,
    figure: false,
  })
  if (svg.localName !== 'svg' || svg.querySelector('script,a,foreignObject,image,use'))
    throw Error('绘图内容无效')
  svg.querySelectorAll('[aria-label$="-grid"] line').forEach((e) => {
    e.setAttribute('stroke', '#e2e8f2')
    e.setAttribute('stroke-opacity', '1')
  })
  if (!mini) {
    const scale = svg.scale('color')
    if (scale && c.legend !== false) {
      const domain = scale.domain
      const ordinal = scale.type === 'ordinal' || scale.type === 'categorical'
      const g = svgNode('g', { 'text-anchor': 'start', 'font-size': 16, fill: '#475977' })
      let end = 22,
        level = 0
      if (ordinal) {
        if (domain.length > 24) throw Error('图例过多，请先筛选分组')
        for (const item of domain) {
          const label = String(item),
            len = Math.min(
              820,
              42 + Array.from(label).reduce((a, ch) => a + (/[^\x00-\xff]/.test(ch) ? 16 : 9), 0),
            )
          if (end + len > width - 15 && end > 22) {
            end = 22
            level += 28
          }
          g.append(
            svgNode('rect', {
              x: end,
              y: level + 6,
              width: 17,
              height: 11,
              rx: 2,
              fill: scale.apply(item),
            }),
            svgNode('text', { x: end + 24, y: level + 17 }, label),
          )
          end += len
        }
      } else {
        const lo = domain[0],
          hi = domain.at(-1)
        if (Number.isFinite(lo) && Number.isFinite(hi)) {
          for (let i = 0; i < 100; i++)
            g.append(
              svgNode('rect', {
                x: 110 + 2 * i,
                y: 6,
                width: 2.1,
                height: 12,
                fill: scale.apply(lo + ((hi - lo) * i) / 99),
              }),
            )
          g.append(
            svgNode('text', { x: 100, y: 18, 'text-anchor': 'end' }, fmt(lo)),
            svgNode('text', { x: 320, y: 18 }, fmt(hi)),
            svgNode(
              'text',
              { x: compact ? 212 : 430, y: compact ? 44 : 18 },
              typeof c.label === 'string' ? c.label : '',
            ),
          )
        }
      }
      if (g.childNodes.length) {
        const pad = level + (compact && !ordinal ? 53 : 32)
        g.setAttribute('transform', 'translate(0,-' + pad + ')')
        svg.append(g)
        svg.setAttribute('viewBox', '0 -' + pad + ' ' + width + ' ' + (height + pad))
        svg.setAttribute('height', height + pad)
      }
    }
    svg.querySelectorAll('title').forEach((t) => {
      if (t.parentNode !== svg) t.parentNode.dataset.tip = t.textContent
      t.remove()
    })
    svg.prepend(svgNode('title', {}, spec.title))
  }
  svg.removeAttribute('width')
  svg.removeAttribute('height')
  return svg.outerHTML
}
