let past = [],
  future = [],
  wire = '',
  gesture = null
const resetEditor = () => {
  past = []
  future = []
  wire = ''
  gesture = null
}
const graph = () => db.graph
const nodeBy = (id) => graph().steps.find((s) => s.id === id)
const fields = {
  method: '方法',
  inputs: '输入数据',
  parameters: '参数与假设',
  script: '脚本或操作',
  outputs: '预期输出',
  checks: '验收条件',
}
const W = 184,
  H = 76,
  edge = (a, b) =>
    `M${a.x},${a.y} C${a.x + Math.max(44, (b.x - a.x) / 2)},${a.y} ${b.x - Math.max(44, (b.x - a.x) / 2)},${b.y} ${b.x},${b.y}`
const port = (s, out = false) => ({ x: s.x + (out ? W : 0), y: s.y + H / 2 })
function canLink(g, a, b) {
  if (
    !g.steps.some((s) => s.id === a) ||
    !g.steps.some((s) => s.id === b) ||
    g.links.some((l) => l.a === a && l.b === b)
  )
    return false
  const seen = new Set(),
    stack = [b]
  while (stack.length) {
    const k = stack.pop()
    if (k === a) return false
    if (seen.has(k)) continue
    seen.add(k)
    for (const l of g.links) if (l.a === k) stack.push(l.b)
  }
  return true
}
function change(label, fn, previous = structuredClone(graph())) {
  past.push(previous)
  if (past.length > 40) past.shift()
  future = []
  fn()
  wire = ''
  graph().binding = ''
  save(label, 'script/workflow.json')
  render()
}
function undo(reverse = false) {
  const from = reverse ? future : past,
    to = reverse ? past : future
  if (!from.length) return
  to.push(graph())
  db.graph = from.pop()
  db.graph.binding = ''
  selected = ''
  wire = ''
  save(reverse ? '重做流程修改' : '撤销流程修改')
  render()
}
function makeStep(name, x, y, method = '') {
  return {
    id: uid(),
    name,
    x,
    y,
    method,
    inputs: '',
    parameters: '',
    script: '',
    outputs: '',
    checks: '',
    file: '',
  }
}
function addNode(parent = '') {
  const p = nodeBy(parent),
    o = graph().offset
  const x = p ? p.x + W + 74 : (70 - o.x) / o.k
  let y = p ? p.y : (80 - o.y) / o.k
  while (graph().steps.some((s) => Math.abs(s.x - x) < W + 8 && Math.abs(s.y - y) < H + 10)) y += 118
  const s = makeStep('步骤 ' + (graph().steps.length + 1), Math.round(x), Math.round(y))
  change('新增步骤', () => {
    graph().steps.push(s)
    if (p) graph().links.push({ a: p.id, b: s.id })
    selected = s.id
  })
  fit()
  editNode(s.id)
}
function template() {
  const spec =
    project === 'gdp'
      ? [
          ['整理统计数据', 'public'],
          ['处理夜间灯光', 'public'],
          ['空间匹配', 'grid'],
          ['预测与两级校准', 'gdp'],
          ['网格制图', 'gdp'],
        ]
      : [
          ['获取站点记录', 'station'],
          ['获取卫星遥感数据', 'public'],
          ['获取气象场', 'era'],
          ['时空匹配', 'grid'],
          ['训练回归模型', 'ml'],
          ['空间验证', 'eval'],
        ]
  const n = spec.length - 3
  const nodes = spec.map(([t, m], i) => makeStep(t, 0, 0, m))
  const links = nodes.slice(0, n).map((s) => ({ a: s.id, b: nodes[n].id }))
  for (let i = n; i < nodes.length - 1; i++) links.push({ a: nodes[i].id, b: nodes[i + 1].id })
  change('插入可编辑模板', () => {
    db.graph = { ...blankGraph(), steps: nodes, links }
    selected = ''
    layout()
  })
  fit()
}
function layout() {
  const depth = {},
    rows = {},
    g = graph()
  for (const s of g.steps) depth[s.id] = 0
  for (let i = 0; i < g.steps.length; i++)
    for (const { a, b } of g.links) depth[b] = Math.max(depth[b], depth[a] + 1)
  for (const s of g.steps) (rows[depth[s.id]] ??= []).push(s)
  for (const [i, row] of Object.entries(rows))
    row.forEach((s, j) => {
      s.x = +i * 266
      s.y = (j - (row.length - 1) / 2) * 132
    })
}
function flowView() {
  const g = graph(),
    ready = doneCount() === 5,
    checked = ready && g.binding === matches(4),
    none = !g.steps.length
  return (
    title(
      '研究流程',
      `<span class="badge">${checked ? '已核对目标' : ready ? '待核对目标' : '设计草稿'}</span>${button('流程文件', 'flow-menu')}${button('＋ 添加步骤', 'add', 'primary')}`,
    ) +
    `
 <div class="canvas"><div class="toolbar">
 ${button('撤销', 'undo', '', '', past.length ? '' : 'disabled') + button('重做', 'redo', '', '', future.length ? '' : 'disabled') + button('自动排列', 'layout', '', '', none ? 'disabled' : '')}
 <i></i>${button('−', 'zoom', '', 0.8, 'aria-label="缩小"')}<span id="scale">100%</span>${button('＋', 'zoom', '', 1.25, 'aria-label="放大"')}${button('适应画布', 'fit')}
 </div><div id="board" aria-label="流程画布"><div id="world"><svg id="wires" width="1" height="1"></svg><div id="nodes"></div></div></div>
 ${none ? `<div class="welcome"><h2>从研究目标开始设计</h2><p>添加步骤，拖动节点排列，连接输入与输出。</p><div class="tools">${button('插入' + (project === 'gdp' ? '人均 GDP' : '空气质量') + '模板', 'template') + button('添加第一步', 'add', 'primary')}</div></div>` : ''}
 <div class="boardFoot" id="guide">${selected ? inspectorTools() : none ? '' : wire ? '选择目标节点的左侧圆点 · Esc 取消' : '拖动右侧圆点连线 · 点击步骤编辑 · 点击连线移除'}</div></div>
 <div class="row under">${fileLink('script/workflow.json')}<div class="tools">${button('提问', 'question', 'quiet')}${ready && !none ? button('核对研究目标', 'bind') : button('查看研究目标', 'page', '', 'goals')}</div></div>`
  )
}
const inspectorTools = () =>
  button('编辑步骤', 'edit', '', selected) +
  button('添加下游', 'child', '', selected) +
  button('与助手核对', 'agent', 'tint') +
  button('删除', 'remove', 'danger', selected)
function drawEdges(cursor) {
  const lines = $('wires')
  if (!lines) return
  lines.innerHTML =
    `<defs><marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path fill="#8397c4" d="M0 0L6 3L0 6Z"/></marker></defs>` +
    graph()
      .links.map(({ a, b }, i) => {
        const d = edge(port(nodeBy(a), true), port(nodeBy(b)))
        return `<g class="edge" data-do="unlink" data-value="${i}"><title>移除连接</title><path d="${d}" stroke="transparent" stroke-width="17"/><path d="${d}" stroke-width="2" marker-end="url(#arr)"/></g>`
      })
      .join('') +
    (cursor && nodeBy(wire)
      ? `<path d="${edge(port(nodeBy(wire), true), cursor)}" fill="none" stroke="#4168ec" stroke-width="2" stroke-dasharray="5 4"/>`
      : '')
}
function transform() {
  const { x, y, k } = graph().offset
  $('world').style.transform = `translate(${x}px,${y}px) scale(${k})`
  $('board').style.backgroundPosition = `${x}px ${y}px`
  $('scale').textContent = Math.round(k * 100) + '%'
}
function paint() {
  if (!$('board')) return
  transform()
  $('nodes').innerHTML = graph()
    .steps.map((s, i) => {
      const category = sample.registry.find((r) => r[0] === s.method)?.[1]
      return `<div class="node ${selected === s.id ? 'chosen' : ''} ${wire === s.id ? 'wired' : ''}" data-id="${esc(s.id)}" style="left:${+s.x}px;top:${+s.y}px"><button class="socket in" aria-label="连接到${esc(s.name)}"></button><button class="nodeText" title="${esc(s.name)}"><small>${String(i + 1).padStart(2, '0')}　${esc(category || '自定义步骤')}</small><strong>${esc(s.name)}</strong></button><button class="socket out" aria-label="从${esc(s.name)}连线"></button></div>`
    })
    .join('')
  typography.apply($('nodes'))
  drawEdges()
}
function fit() {
  if (!$('board')) return
  const s = graph().steps,
    o = graph().offset,
    b = $('board')
  if (!s.length) {
    Object.assign(o, blankGraph().offset)
    transform()
    return
  }
  const x = Math.min(...s.map((a) => a.x)),
    y = Math.min(...s.map((a) => a.y))
  const w = Math.max(...s.map((a) => a.x)) + W - x,
    h = Math.max(...s.map((a) => a.y)) + H - y
  o.k = Math.max(0.12, Math.min(1.15, (b.clientWidth - 68) / w, (b.clientHeight - 150) / h))
  o.x = (b.clientWidth - w * o.k) / 2 - x * o.k
  o.y = (b.clientHeight - h * o.k) / 2 - y * o.k
  transform()
  save()
}
function zoom(z) {
  const o = graph().offset,
    k = Math.min(2, Math.max(0.12, o.k * z)),
    b = $('board')
  o.x = b.clientWidth / 2 + ((o.x - b.clientWidth / 2) * k) / o.k
  o.y = b.clientHeight / 2 + ((o.y - b.clientHeight / 2) * k) / o.k
  o.k = k
  transform()
  save()
}
function connect(a, b) {
  wire = ''
  if (!canLink(graph(), a, b)) {
    notice('无法连接，请检查重复、自连接或循环依赖')
    render()
    return
  }
  change('连接步骤', () => {
    graph().links.push({ a, b })
    selected = b
  })
}
function point(e) {
  const r = $('board').getBoundingClientRect(),
    o = graph().offset
  return { x: (e.clientX - r.left - o.x) / o.k, y: (e.clientY - r.top - o.y) / o.k }
}
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('#board')
  if (!b || e.button !== 0 || e.target.closest('.edge') || gesture) return
  const n = e.target.closest('.node'),
    id = n?.dataset.id
  const action = e.target.closest('.out') ? 'wire' : e.target.closest('.in') ? 'target' : n ? 'move' : 'pan'
  if (action === 'wire') {
    wire = id
    selected = ''
    $('guide').textContent = '连接到下一个步骤的左侧圆点'
  }
  gesture = {
    key: e.pointerId,
    id,
    action,
    x: e.clientX,
    y: e.clientY,
    origin: structuredClone(graph()),
    start: { ...(n ? nodeBy(id) : graph().offset) },
    n,
  }
  b.setPointerCapture(e.pointerId)
})
document.addEventListener('pointermove', (e) => {
  const d = gesture
  if (!d || d.key !== e.pointerId || !$('board')) return
  const dx = e.clientX - d.x,
    dy = e.clientY - d.y
  if (Math.hypot(dx, dy) < 4 && !d.moved) return
  d.moved = true
  if (d.action === 'wire') drawEdges(point(e))
  if (d.action === 'move') {
    const s = nodeBy(d.id)
    s.x = Math.round(d.start.x + dx / graph().offset.k)
    s.y = Math.round(d.start.y + dy / graph().offset.k)
    d.n.style.left = s.x + 'px'
    d.n.style.top = s.y + 'px'
    drawEdges()
  }
  if (d.action === 'pan') {
    graph().offset.x = d.start.x + dx
    graph().offset.y = d.start.y + dy
    transform()
  }
})
document.addEventListener('pointerup', (e) => {
  const d = gesture
  if (!d || d.key !== e.pointerId) return
  gesture = null
  if (!$('board')) return
  const dest = document.elementFromPoint(e.clientX, e.clientY)?.closest('.node')?.dataset.id
  if (d.action === 'wire') {
    if (dest && dest !== d.id) connect(d.id, dest)
    else {
      if (d.moved) wire = ''
      render()
    }
  } else if (!d.moved && wire && d.id) connect(wire, d.id)
  else if (d.action === 'move') {
    selected = d.id
    if (d.moved) change('移动步骤', () => {}, d.origin)
    else {
      render()
      editNode(d.id)
    }
  } else if (!d.moved) {
    selected = ''
    wire = ''
    render()
  } else save()
})
document.addEventListener('pointercancel', () => {
  if (gesture) {
    db.graph = gesture.origin
    gesture = null
    wire = ''
    render()
  }
})
function docsFor(k) {
  const row = sample.registry.find((r) => r[0] === k)
  return row
    ? row
        .slice(2)
        .map((file, i) => button(i ? 'Skill' : 'Method', 'doc', 'quiet', file))
        .join('')
    : ''
}
function editNode(id) {
  selected = id
  const s = nodeBy(id)
  const opts = { '': '自行填写', ...Object.fromEntries(sample.registry.map((x) => x.slice(0, 2))) }
  const paths = (window.workspace ? files.map((f) => f.file) : Object.keys(virtualFiles())).filter((f) =>
    f.includes('/'),
  )
  if (s.file && !paths.includes(s.file)) paths.push(s.file)
  modal(
    '编辑步骤',
    `<div class="form"><label>名称<input id="nodeName" maxlength="90" value="${esc(s.name)}"></label>
 <div class="row"><label>关联方法 ${select('method', opts, s.method, '选择方法')}</label><div class="tools" id="docs">${docsFor(s.method)}</div></div>
 <label>关联项目文件 ${select('related', { '': '未关联', ...Object.fromEntries(paths.map((f) => [f, (folders[f.split('/')[0]] || '项目') + ' · ' + friendlyFile(f)])) }, s.file, '关联文件')}</label>
 <div id="relatedLink">${s.file ? fileLink(s.file) : ''}</div>
 ${Object.entries(fields)
   .slice(1)
   .map(([k, v]) => field(k, v, s[k], '', 2))
   .join('')}
 <div class="tools end">${button('删除步骤', 'remove', 'danger', id)}${button('添加下游', 'child', '', id)}${button('保存并核对', 'edit-agent', '', id)}${button('保存步骤', 'apply', 'primary', id)}</div></div>`,
    'editor',
  )
}
function applyStep(id) {
  const s = nodeBy(id),
    name = $('nodeName').value.trim()
  if (!name) {
    notice('请输入步骤名称')
    return false
  }
  change('编辑步骤 · ' + name, () => {
    s.name = name
    s.file = $('related').value
    for (const k of Object.keys(fields)) s[k] = $(k).value
  })
  closeModal()
  return true
}
function readGraph(g) {
  const out = blankGraph()
  if (!Array.isArray(g.steps) || g.steps.length > 150 || !Array.isArray(g.links) || g.links.length > 600)
    throw Error('流程图格式错误或规模超限')
  const ids = new Set()
  for (const s of g.steps) {
    if (
      !/^[a-z0-9_-]{1,64}$/i.test(s.id) ||
      typeof s.id !== 'string' ||
      Object.hasOwn(Object.prototype, s.id) ||
      ids.has(s.id) ||
      ![s.x, s.y].every((x) => Number.isFinite(x) && Math.abs(x) < 100000) ||
      typeof s.name !== 'string' ||
      !s.name.trim() ||
      s.name.length > 90
    )
      throw Error('请检查步骤名称、编号和坐标')
    ids.add(s.id)
    const row = makeStep(s.name, s.x, s.y)
    row.id = s.id
    for (const k of [...Object.keys(fields), 'file']) {
      if (s[k] != null && (typeof s[k] !== 'string' || s[k].length > 50000)) throw Error('字段格式错误')
      row[k] = s[k] || ''
    }
    if (row.file && !/^(data|script|study|review|result|literature_search)\/[^/\\:]+$/.test(row.file))
      row.file = ''
    out.steps.push(row)
  }
  for (const { a, b } of g.links) {
    if (!canLink(out, a, b)) throw Error('连接无效、重复或存在循环')
    out.links.push({ a, b })
  }
  return out
}
function flowMenu() {
  modal(
    '流程文件',
    `<p>${fileLink('script/workflow.json')}</p><div class="tools">${button('导入流程', 'import-flow') + button('导出流程', 'export-flow') + button('插入项目模板', 'template') + button('清空画布', 'clear', 'danger')}</div>
 <div class="folderList">${graph()
   .steps.map(
     (s) =>
       `<div class="entry">${button(esc(s.name), 'edit', 'quiet', s.id)}${s.file ? fileLink(s.file) : ''}</div>`,
   )
   .join('')}</div>`,
  )
}
function bind() {
  if (!confirmed(4) || !graph().steps.length) return
  modal(
    '核对研究目标',
    `<p class="prose">${esc(db.study[4])}</p>${graph()
      .steps.map(
        (s) =>
          `<div class="entry"><strong>${esc(s.name)}</strong><span>${esc(s.checks || '未设置验收条件')}</span></div>`,
      )
      .join('')}<div class="tools end">${button('确认对应关系', 'bound', 'primary')}</div>`,
  )
}
function nodeKeys(e) {
  if (view !== 'flow' || $('dialog').open || !db) return
  const n = e.target.closest('.node')
  if (e.key === 'Escape') {
    selected = ''
    wire = ''
    render()
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    undo(e.shiftKey)
  }
  if (n && ['Enter', ' '].includes(e.key)) {
    e.preventDefault()
    const id = n.dataset.id
    if (e.target.closest('.out')) {
      wire = id
      selected = ''
      render()
    } else if (wire) connect(wire, id)
    else {
      selected = id
      render()
      editNode(id)
    }
  }
}
document.addEventListener('keydown', nodeKeys)
