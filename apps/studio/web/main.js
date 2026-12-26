'use strict'
const $ = (id) => document.getElementById(id)
const esc = (t) =>
  String(t ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const uid = () => crypto.randomUUID()
const icon = (k, n = 17) =>
  `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none">${symbols[k] || ''}</svg>`
const button = (t, action, cls = '', value = '', extra = '') =>
  `<button data-do="${action}" data-value="${esc(value)}" class="${cls}" ${extra}>${t}</button>`
const mini = (glyph, title, action, value = '') =>
  button(icon(glyph), action, 'mini', value, `aria-label="${title}" title="${title}"`)
const select = (name, options, current, label) =>
  `<select id="${name}" aria-label="${label}">${Object.entries(options)
    .map(
      ([k, v]) => `<option value="${esc(k)}" ${String(current) === k ? 'selected' : ''}>${esc(v)}</option>`,
    )
    .join('')}</select>`
const fmt = (x, n = 2) =>
  Number.isFinite(+x)
    ? Number(x).toLocaleString('zh-CN', { maximumFractionDigits: n, minimumFractionDigits: n })
    : '—'
const when = (t) =>
  new Date(t).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
const stamp = () => new Date().toISOString()
const pages = { goals: '研究目标', flow: '研究流程', results: '结果展示', review: '研究审查' }
const stages = ['研究话题', '现有研究梳理', '研究问题', '已有数据基础', '研究目标']
const paths = [
  'study/topic.md',
  'literature_search/synthesis.md',
  'study/question.md',
  'data/basis.md',
  'study/objectives.md',
]
const folders = {
  literature_search: '文献检索',
  study: '研究设计',
  data: '数据',
  script: '脚本与流程',
  result: '结果',
  review: '审查记录',
}
const scope = window.workspace ? 'local' : 'showcase'
const [p0, view0] = location.hash.slice(1).split('/')
let project = ['air', 'gdp'].includes(p0) ? p0 : 'air',
  view = Object.hasOwn(pages, view0) ? view0 : 'goals'
let db,
  payload,
  files = [],
  revision = '',
  base = '',
  stage = 0,
  selected = '',
  tab = 'all',
  folder = 'study',
  saved = true,
  version = 0,
  busy = false
let saveQueue = Promise.resolve(),
  noticeTimer,
  activeJob = null
const current = () => sample.title[project]
const key = () => 'airmosaic-studio-example-v1-' + project
const blankGraph = () => ({ steps: [], links: [], offset: { x: 0, y: 0, k: 1 }, binding: '' })
const fresh = () => ({
  study: [sample.topics[project], '', '', '', ''],
  graph: blankGraph(),
  figures: [],
  review: { discussions: [], events: [], checks: [], pending: {}, threads: [], icons: {} },
})
const glyph = (role, name) => db.review.icons?.[role] ?? name
const pageIcon = (k) =>
  glyph(k, { goals: 'target', flow: 'workflow', results: 'chart-column', review: 'messages-square' }[k])
function notice(msg) {
  if ($('dialog').open) {
    const inline = $('dialogAlert') || document.createElement('div')
    inline.id = 'dialogAlert'
    inline.setAttribute('role', 'status')
    inline.textContent = msg
    $('inside').prepend(inline)
    clearTimeout(noticeTimer)
    noticeTimer = setTimeout(() => inline.remove(), 4500)
    return
  }
  $('notice').textContent = msg
  $('notice').className = 'visible'
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => ($('notice').className = ''), 4300)
}
function settingsButton(action) {
  return button(
    icon('settings-2', 16) + '<span>设置</span>',
    action,
    'settingsButton',
    '',
    'aria-label="设置" title="账户与 API 设置"',
  )
}
function modal(name, body, mode = '') {
  $('dialog').querySelector('[data-do=settings-chat]')?.remove()
  if (mode === 'consult' && body.includes('id="ask"'))
    $('dialogTitle').insertAdjacentHTML('afterend', settingsButton('settings-chat'))
  $('dialog').className = mode
  $('dialogTitle').textContent = name
  $('inside').innerHTML = body
  typography.apply($('dialogTitle'), $('inside'))
  if (!$('dialog').open) $('dialog').showModal()
  $('inside').scrollTop = 0
}
function closeModal() {
  if ($('dialog').open) $('dialog').close()
}
$('dialog').addEventListener('cancel', (e) => {
  if (busy) e.preventDefault()
  else if (settingsBack !== null && $('dialog').classList.contains('settings')) {
    e.preventDefault()
    settingsReturn()
  }
})
$('dialog').addEventListener('close', () => {
  if (!$('dialog').open) $('inside').replaceChildren()
})
function download(name, value, type = 'application/json') {
  const a = document.createElement('a'),
    blob =
      value instanceof Blob
        ? value
        : new Blob([typeof value === 'string' ? value : JSON.stringify(value, null, 2)], { type })
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
const addEvent = (label, detail = '') => db.review.events.unshift({ at: stamp(), label, detail })
function status(text) {
  if ($('sync')) $('sync').textContent = text
}
function save(label, detail = '') {
  if (label) addEvent(label, detail)
  const count = ++version,
    snapshot = structuredClone(db),
    id = project
  saved = false
  status('正在保存…')
  saveQueue = saveQueue.then(async () => {
    try {
      if (window.workspace) {
        const result = await workspace.call('save', { id, state: snapshot, revision })
        revision = result.revision
        files = result.files
      } else localStorage.setItem(key(), JSON.stringify(snapshot))
      if (count === version) {
        saved = true
        status(window.workspace ? '已写入项目' : '已保存在浏览器')
      }
      return true
    } catch (e) {
      notice(e.message)
      status('未保存 · 导出备份')
      return false
    }
  })
  return saveQueue
}
window.addEventListener('beforeunload', (e) => {
  if (!saved) {
    e.preventDefault()
    e.returnValue = ''
  }
})
function firstUnconfirmed() {
  const index = stages.findIndex((_, i) => !confirmed(i))
  return index < 0 ? 4 : index
}
async function openProject(id) {
  if (busy) return
  if (!saved && !(await saveQueue)) {
    notice('请先备份未保存内容')
    return
  }
  busy = true
  try {
    if (window.workspace) {
      const record = await workspace.call('open', { id })
      ;({ state: db, files, payload, base, revision } = record)
    } else {
      project = id
      db = JSON.parse(localStorage.getItem(key()) || 'null') || fresh()
      payload = sample
    }
    project = id
    stage = firstUnconfirmed()
    selected = ''
    activeJob = null
    tab = 'all'
    folder = 'study'
    resetEditor()
    resetCharts()
    settingsBack = null
    try {
      await settingsRequest('list')
    } catch {
      preferences = { profiles: [], selected: {}, cli: false }
      notice('助手配置暂不可用，已使用手动转交。')
    }
    closeModal()
    render()
  } catch (e) {
    $('page').innerHTML =
      `<article class="problem"><h2>项目未能打开</h2><p>${esc(e.message)}</p>${button('重新读取', 'reload')}</article>`
  } finally {
    busy = false
  }
}
function go(where) {
  view = where
  closeModal()
  document.body.classList.remove('menu')
  render()
  window.scrollTo(0, 0)
}
function render() {
  $('tip').hidden = true
  history.replaceState(null, '', '#' + project + '/' + view)
  document.title = current() + ' · ' + pages[view] + ' | AirMosaic'
  document.body.dataset.view = view
  $('rail').innerHTML =
    `<div class="brand"><svg width="28" height="26" viewBox="0 0 38 36" aria-hidden="true"><path fill="#305cec" d="M0 29 14 4h9L9 29z"/><path fill="#92aafb" d="M20 12 30 29H19l-4-7z"/><path fill="#263d85" d="m19 4 8 0 11 19h-8z"/></svg>AirMosaic ${mini('panel-left', '收起侧栏', 'menu')}</div>
 <div class="sectionName">研究项目</div>
 ${Object.keys(sample.title)
   .map((id) => button(esc(sample.title[id]), 'project', 'project ' + (id === project ? 'active' : ''), id))
   .join('')}
 <div class="sectionName">工作区</div>
 <nav>${Object.entries(pages)
   .map(([k, v]) =>
     button(
       (pageIcon(k) ? icon(pageIcon(k)) : '') + v,
       'page',
       'navItem ' + (k === view ? 'active' : ''),
       k,
     ),
   )
   .join('')}</nav>
 <div class="sectionName row">项目文件 ${window.workspace && navigator.platform.startsWith('Win') ? mini('folder-open', '打开项目目录', 'explore') : ''}</div>
 <div class="fileNav">${Object.entries(folders)
   .map(([k, v]) => button(esc(v) + '<span>' + k + '</span>', 'files', 'fileRow', k))
   .join('')}</div>
 <div class="bottom">${button('界面图标', 'icons', 'quiet')}${button('导出项目', 'export', 'quiet')}</div>`
  $('top').innerHTML =
    `<div class="crumb">${mini('menu', '显示项目菜单', 'menu')}<span>${current()}</span><i>/</i><strong>${pages[view]}</strong></div><div class="tools">${button(saved ? (window.workspace ? '已写入项目' : '已保存在浏览器') : '尚未保存', 'sync', 'sync', '', 'id="sync"')}${button(db.review.pending[contextFor()]?.mode === 'desktop' ? '等待助手回复' : '研究助手', 'agent', 'tint')}${settingsButton('settings')}</div>`
  $('page').innerHTML = { goals: goalsView, flow: flowView, results: chartsView, review: reviewView }[
    view
  ]()
  typography.apply($('rail'), $('top'), $('page'))
  if (view === 'results') refreshFigures()
  if (view === 'goals') typography.study()
  if (view === 'flow') requestAnimationFrame(paint)
}
const title = (name, ops = '') =>
  `<div class="title"><h1>${esc(name)}</h1><div class="tools">${ops}</div></div>`
const fileLink = (path) => button(esc(friendlyFile(path)), 'file', 'filelink', path)
function virtualFiles() {
  const x = Object.fromEntries(paths.map((p, i) => [p, db.study[i]]))
  Object.assign(x, {
    'script/workflow.json': db.graph,
    'review/record.json': db.review,
    'result/charts.json': db.figures,
    'data/basis.md': db.study[3],
  })
  if (project === 'gdp') payload.grids.forEach((g) => (x['result/grid_' + g.year + '.json'] = g))
  else x['result/model_metrics.json'] = payload.models
  return x
}
async function listFiles(area) {
  folder = area
  if (window.workspace && (await saveQueue)) files = (await workspace.call('open', { id: project })).files
  const rows = (window.workspace ? files : Object.keys(virtualFiles()).map((file) => ({ file }))).filter(
    (x) => x.file.startsWith(area + '/'),
  )
  modal(
    folders[area],
    `<p class="path">${esc(current() + ' / ' + folders[area])}</p>
 ${rows.map(({ file, size }) => `<div class="entry">${fileLink(file)}<small>${size == null ? '' : fmt(size / 1024, 1) + ' KB'}</small></div>`).join('')}
 ${window.workspace && area === 'script' ? button('查看工作流示例脚本', 'source-script', 'quiet') : ''}<div class="tools end">${area === 'script' ? button('编辑流程', 'page', '', 'flow') : area === 'result' ? button('查看图表', 'page', '', 'results') : ''}${window.workspace && navigator.platform.startsWith('Win') ? button('打开文件夹', 'explore', 'primary', area) : ''}</div>`,
  )
}
let viewed = null
async function showFile(file, doc = false) {
  await saveQueue
  const value = virtualFiles()[file]
  if (!window.workspace && doc) {
    window.open('https://github.com/yctrrr/airmosaic-ai/blob/main/' + file, '_blank', 'noopener')
    return
  }
  const blob = window.workspace
    ? await workspace.call('file', { id: project, file, doc }, true)
    : new Blob([typeof value === 'string' ? value : JSON.stringify(value, null, 2)])
  viewed = { file, blob }
  let html = ''
  if (/\.json$/i.test(file)) {
    try {
      html =
        blob.size > 5000000
          ? '<p>文件较大，请下载查看。</p>'
          : fileReading(file, JSON.parse((await blob.text()).replace(/^\uFEFF/, '')))
    } catch {
      html = '<p>暂时无法排版该文件，可下载原件查看。</p>'
    }
  } else {
    const value = await blob.slice(0, 90000).text()
    if (/\.(md|txt)$/i.test(file)) html = prose(value)
    else if (/\.csv$/i.test(file)) {
      const rows = value
        .trim()
        .split(/\r?\n/)
        .map((r) => r.split(','))
      html = dataTable(rows.shift(), rows)
    } else if (/\.(R|py|ps1|js)$/i.test(file)) html = '<pre>' + esc(value) + '</pre>'
    else html = '<p>下载文件或在项目目录中打开。</p>'
  }
  modal(
    friendlyFile(file),
    '<div class="document">' +
      html +
      '</div><div class="tools end">' +
      button('下载原件', 'file-save', 'primary') +
      '</div>',
    'wide',
  )
}
function iconsView() {
  const choices = {
    none: '不显示',
    target: '目标',
    workflow: '节点',
    moon: '夜光',
    wind: '风场',
    map: '地图',
    database: '数据',
    'chart-column': '图表',
    'messages-square': '对话',
    'book-open': '文献',
  }
  modal(
    '项目图标',
    `<p>只设置四个工作区入口，当前项目单独保存。</p>${Object.entries(pages)
      .map(
        ([k, t]) =>
          `<label class="entry">${t} ${select('ico-' + k, choices, pageIcon(k) || 'none', t)}</label>`,
      )
      .join(
        '',
      )}<div class="tools end">${button('全部隐藏', 'hide-icons')}${button('保存', 'save-icons', 'primary')}</div>`,
  )
}
