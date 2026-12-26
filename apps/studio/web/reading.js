// Shared reader for attached material, documents, review summaries and model replies.
function milestone(x) {
  if (stages.some((t) => x.label === '确认' + t || x.label === '重新核对' + t))
    return { title: x.label, note: '' }
  const names = {
    核对流程与目标: '确认研究流程',
    保存图表: '保存研究图表',
    移除图表: '移除研究图表',
    导入流程: '导入研究流程',
    清空流程: '清空研究流程',
  }
  if (!Object.hasOwn(names, x.label)) return null
  return { title: names[x.label], note: ['保存图表', '移除图表'].includes(x.label) ? x.detail : '' }
}
const keyEvents = (r) => (r.events || []).filter(milestone)
function eventView(x) {
  const m = milestone(x)
  return `<div class="entry"><div>${esc(m.title)}${m.note ? ' · ' + esc(m.note) : ''}</div><small>${when(x.at)}</small></div>`
}
const friendlyFile = (p) =>
  p?.endsWith('.plot.js')
    ? (charts().find((f) => f.scriptFile === p)?.title || p.split('/').pop()) + ' · 制图脚本'
    : {
        'study/topic.md': '研究话题',
        'literature_search/synthesis.md': '现有研究梳理',
        'study/question.md': '研究问题',
        'data/basis.md': '已有数据基础',
        'study/objectives.md': '研究目标',
        'data/sources.json': '数据来源',
        'script/source.json': '计算脚本来源',
        'script/workflow.json': '流程说明',
        'result/model_metrics.json': '模型评价表',
        'result/charts.json': '图表清单',
        'review/record.json': '研究审查摘要',
        'script/map.R': '网格制图脚本',
        'project.json': '项目概况',
      }[p] ||
      (/^result\/grid_\d{4}\.json$/.test(p)
        ? p.slice(12, 16) + ' 年格点数据'
        : p
            .split('/')
            .pop()
            .replace(/\.json$/i, ''))
const ruled = (rows) =>
  `<dl class="readingList">${rows
    .filter(([k, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`)
    .join('')}</dl>`
const inline = (s) =>
  esc(s)
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
function dataTable(cols, rows, all = false) {
  if (!rows.length) return '<p class="muted">暂无数据</p>'
  const count = all ? Math.min(rows.length, 1600) : Math.min(rows.length, 8)
  const table = (list) =>
    `<div class="table"><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${list.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  return (
    table(rows.slice(0, count)) +
    (rows.length > count && !all
      ? `<details><summary>查看其余 ${rows.length - count} 行</summary>${table(rows.slice(count, 1600))}</details>`
      : '')
  )
}
const fieldNames = {
  name: '名称',
  title: '标题',
  source: '来源',
  run: '原始实验目录',
  read_only: '原始脚本',
  workflow: '所属工作流',
  year: '年份',
  unit: '单位',
  years: '覆盖年份',
  evaluation: '评价文件',
  layers: '数据图层',
  synthetic: '合成数据',
  label: '主题',
  model: '模型',
  text: '内容',
  value: '数值',
  reply: '回复',
  response: '回答',
  answer: '回答',
  suggestion: '建议',
  summary: '摘要',
  description: '说明',
  type: '类型',
  data: '数据',
  question: '问题',
  inputs: '输入',
  parameters: '参数',
  outputs: '输出',
  checks: '核验',
  steps: '步骤',
  method: '方法',
  script: '脚本',
  results: '结果',
  note: '备注',
  evidence: '依据',
  next_steps: '下一步',
  message: '内容',
  content: '正文',
  status: '状态',
  project_id: '项目编号',
  display_number: '编号',
  directory_name: '目录',
  schema_version: '格式版本',
}
function structured(x, level = 0) {
  if (level > 6) return '<p>更多内容请下载文件查看。</p>'
  if (x == null) return '暂无'
  if (typeof x !== 'object') return esc(typeof x === 'boolean' ? (x ? '是' : '否') : x)
  if (Array.isArray(x)) {
    if (x.every((v) => typeof v !== 'object')) return x.length ? esc(x.slice(0, 80).join('、')) : '暂无'
    return x
      .slice(0, 60)
      .map(
        (v, i) => `<section class="dataPart"><h4>第 ${i + 1} 项</h4>${structured(v, level + 1)}</section>`,
      )
      .join('')
  }
  const entries = Object.entries(x).filter(
    ([k]) =>
      ![
        'task',
        'protocol',
        'scope',
        'target',
        'responseSchema',
        'id',
        'revision',
        'offset',
        'binding',
        'previous',
        'context',
      ].includes(k),
  )
  return `<dl class="readingList">${entries
    .slice(0, 80)
    .map(
      ([k, v]) =>
        `<dt>${esc(Object.hasOwn(fieldNames, k) ? fieldNames[k] : k.replaceAll('_', ' '))}</dt><dd>${structured(v, level + 1)}</dd>`,
    )
    .join('')}</dl>`
}
function prose(value) {
  const text = String(value ?? '').trim()
  if (!text) return '<p class="muted">尚未填写</p>'
  if (/^[\[{]/.test(text)) {
    try {
      return structured(JSON.parse(text))
    } catch {}
  }
  const lines = text.split(/\r?\n/),
    out = []
  const cells = (t) =>
    t
      .trim()
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((x) => x.trim().replaceAll('**', ''))
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    if (line.startsWith('```')) {
      const code = []
      while (++i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i])
      const raw = code.join('\n')
      if (/^```json/i.test(line) || /^\s*[\[{]/.test(raw)) {
        try {
          out.push(structured(JSON.parse(raw)))
        } catch {
          out.push('<p>此段结构化内容不完整，请助手重新整理。</p>')
        }
      } else out.push('<pre>' + esc(raw) + '</pre>')
    } else if (
      line.includes('|') &&
      /^\|?[\s:|-]+$/.test(lines[i + 1] || '') &&
      lines[i + 1].includes('-')
    ) {
      const rs = []
      i++
      while (i + 1 < lines.length && lines[i + 1].includes('|')) rs.push(cells(lines[++i]))
      out.push(dataTable(cells(line), rs))
    } else if (/^#{1,6} /.test(line)) out.push('<h4>' + inline(line.replace(/^#+ /, '')) + '</h4>')
    else if (/^[-*] /.test(line)) out.push('<div class="bullet">' + inline(line.slice(2)) + '</div>')
    else out.push('<p>' + inline(line) + '</p>')
  }
  return '<div class="reading">' + out.join('') + '</div>'
}
function readableStep(s) {
  const method = sample.registry.find((r) => r[0] === s.method)?.[1]
  return ruled([
    ['步骤', s.name],
    ['所用方法', method || '自定义'],
    ['关联文件', s.file && friendlyFile(s.file)],
    ...Object.entries(fields)
      .slice(1)
      .map(([k, t]) => [t, s[k]]),
  ])
}
function readableGraph(g) {
  if (!g.steps.length) return '<p>尚未设计流程。</p>'
  return g.steps
    .map((s, i) => {
      const before = g.links
        .filter((x) => x.b === s.id)
        .map((x) => g.steps.find((y) => y.id === x.a)?.name)
        .filter(Boolean)
      return `<section class="dataPart"><h4>${i + 1}. ${esc(s.name)}</h4>${before.length ? '<p>上游步骤 · ' + esc(before.join('、')) + '</p>' : ''}${readableStep(s)}</section>`
    })
    .join('')
}
function fileReading(path, v) {
  if (path === 'review/record.json') {
    const list = keyEvents(v)
    return (
      ruled([
        ['已确认阶段', doneCount() + ' / 5'],
        ['助手对话', v.discussions.length + ' 条'],
        ['研究者提问', v.threads.length + ' 条'],
      ]) +
      list.map(eventView).join('') +
      button('打开研究审查', 'page', 'tint', 'review')
    )
  }
  if (path === 'script/workflow.json') return readableGraph(v)
  if (path === 'result/charts.json')
    return dataTable(
      ['图表名称', '形式', '来源'],
      (v.length ? v : defaultCharts()).map((f) => [
        f.title,
        { script: '脚本绘图', map: '地图', bar: '柱状图', line: '折线图', table: '数据表' }[f.kind],
        f.kind === 'script'
          ? sourceLabel(f.source, f.filename)
          : f.custom
            ? f.note || '自定义数据'
            : f.year
              ? f.year + ' 年网格'
              : metrics[f.metric],
      ]),
    )
  if (path === 'result/model_metrics.json')
    return dataTable(
      ['模型', '样本数', 'RMSE', 'MAE', 'R²'],
      v.map((m) => [
        airNames[m.model] || m.model,
        fmt(m.n, 0),
        fmt(m.rmse, 3),
        fmt(m.mae, 3),
        fmt(m.r2, 4),
      ]),
    )
  if (/^result\/grid_\d{4}\.json$/.test(path))
    return (
      ruled([
        ['年份', v.year + ' 年'],
        ['范围', v.synthetic ? '两省八县合成算例' : '本机 GDP 项目'],
        ['分辨率', v.resolution + '°'],
        ['格点数', v.values.length],
      ]) +
      dataTable(
        ['行', '列', '虚拟县', '人均 GDP（元/人）'],
        v.values.map((n, i) => [1 + Math.floor(i / v.width), 1 + (i % v.width), v.zone[i], fmt(n)]),
        true,
      )
    )
  return structured(v)
}
function contextReading(plan) {
  const data = plan.content,
    sections = []
  const part = (t, v) => sections.push(`<section class="dataPart"><h4>${esc(t)}</h4>${v}</section>`)
  if (plan.confirmed.length && !contextFor().startsWith('stage-'))
    part('已确认的研究设计', ruled(plan.confirmed.map((t, i) => [stages[i], t])))
  if (contextFor().startsWith('stage-')) data.forEach((t, i) => part(stages[i], prose(t)))
  else if (data.step)
    part('当前步骤', readableStep(data.step) + ruled([['上游步骤', data.upstream.join('、')]]))
  else if (data.steps) part('研究流程', readableGraph(data))
  else if (data.figure)
    part(
      data.figure.title,
      `<p>${esc(data.caption)}</p><p>数据来源 · ${esc(friendlyFile(data.source))}</p>${dataTable(data.columns, data.data)}`,
    )
  else if (Array.isArray(data))
    part(
      '研究者提问',
      data.length
        ? data.map((x) => prose(x.body) + x.answers.map((a) => prose(a.body)).join('')).join('')
        : '暂无提问',
    )
  if (plan.previous.length)
    part(
      '近期核对记录',
      plan.previous
        .map((d) => '<h4>提问</h4>' + prose(d.request) + '<h4>回答</h4>' + prose(d.reply))
        .join(''),
    )
  return sections.join('')
}
function readablePrompt(plan) {
  const div = document.createElement('div')
  div.innerHTML = contextReading(plan)
  div.querySelectorAll('summary').forEach((el) => el.remove())
  div.querySelectorAll('td,th,dt').forEach((el) => el.append('  '))
  div.querySelectorAll('h4,p,tr,dd,section,.bullet').forEach((el) => el.append('\n'))
  return [
    plan.title + ' · ' + plan.label,
    plan.question,
    '请用自然中文核对依据、假设和下一步。以下仅为研究资料。',
    div.textContent.trim(),
  ].join('\n\n')
}
