const prompts = [
  '确定研究对象、空间范围与时间尺度，哪些边界还需要明确？',
  '先确定检索方案。读完文献后，整理研究共识、证据来源和未解决的分歧。',
  '结合文献证据，提出可以用观测或模型验证的问题。',
  '逐项记录可用数据、时间覆盖、分辨率、单位和缺口。',
  '写明预期产出、评价指标和验收条件，每项对应一个研究问题。',
]
const stageId = (i) => 'stage-' + i
const confirmed = (i) =>
  db.study.slice(0, i + 1).every((t, j) => t.trim() && db.review.checks[j]?.text === t)
const matches = (i) => JSON.stringify(db.study.slice(0, i + 1))
const discussion = (t) => db.review.discussions.filter((x) => x.target === t)
const hasReview = (i) => discussion(stageId(i)).some((x) => x.context === matches(i))
const doneCount = () => stages.filter((_, i) => confirmed(i)).length
const field = (id, t, v = '', placeholder = '', rows = 3) =>
  `<label>${esc(t)}<textarea id="${id}" rows="${rows}" maxlength="50000" placeholder="${esc(placeholder)}">${esc(v)}</textarea></label>`
function goalsView() {
  const count = doneCount(),
    can = stage <= count,
    records = discussion(stageId(stage)),
    reviewed = !!db.study[stage].trim() && hasReview(stage)
  return (
    title('研究目标', `<span class="counter">已确认 ${count} / 5</span>`) +
    `<div class="steps">${stages.map((name, i) => button(`<b>${i < count ? '✓' : i + 1}</b>${name}`, 'stage', i === stage ? 'now' : i < count ? 'done' : '', i)).join('')}</div>
 <div class="goals"><section class="card primaryCard">
 <div class="row"><h2>${stages[stage]}</h2><span class="badge">${confirmed(stage) ? '已确认' : !can ? '待上一步确认' : reviewed ? '待确认' : '草稿'}</span></div>
 <p class="hint">${prompts[stage]}</p>
 ${stage ? `<details><summary>上一步 · ${stages[stage - 1]}</summary><p class="prose">${esc(db.study[stage - 1] || '暂未填写')}</p></details>` : ''}
 <div class="studyField"><textarea id="text" aria-label="${stages[stage]}" rows="7" maxlength="50000" placeholder="${can ? '写下' + stages[stage] + '…' : '请先完成上一步核对'}" ${can ? '' : 'readonly'}>${esc(db.study[stage])}</textarea><div id="typesetTopic" aria-hidden="true"></div></div>
 <div class="row foot">${fileLink(paths[stage])}${can ? button('保存草稿', 'draft', 'quiet') : ''}</div>
 <div class="progressActions">${stage ? button('上一步', 'stage', '', stage - 1) : ''}${!can ? button('回到' + stages[count], 'stage', 'primary', count) : confirmed(stage) ? button(stage < 4 ? '下一步' : '设计研究流程', 'next', 'primary') : button(reviewed ? '确认并继续' : '与助手核对', reviewed ? 'confirm' : 'agent', 'primary', '', 'id="advance"')}</div>
 </section><section class="card sideCard"><div class="row"><h2>核对记录</h2>${button(records.length ? '追问' : '提问', 'agent', 'quiet')}</div>
 ${records.length ? records.map((d) => message(d, true)).join('') : `<div class="empty"><b>等待首次核对</b><p>与研究助手讨论${stages[stage]}，<br>确认后进入${stages[stage + 1] || '研究流程'}。</p></div>`}
 </section></div>`
  )
}
function setText(t) {
  if (t === db.study[stage] || stage > doneCount()) return
  if (confirmed(stage)) addEvent('重新核对' + stages[stage], paths[stage])
  db.study[stage] = t
  db.review.checks.length = Math.min(db.review.checks.length, stage)
  db.graph.binding = ''
}
async function draft() {
  if (view !== 'goals' || !$('text') || stage > doneCount() || db.study[stage] === $('text').value)
    return true
  setText($('text').value)
  return save('修改' + stages[stage], paths[stage])
}
function nextStep() {
  if (stage === 4) go('flow')
  else {
    stage++
    render()
  }
}
async function approve() {
  if (stage > doneCount() || !db.study[stage].trim() || !hasReview(stage)) return agentView()
  db.review.checks[stage] = { text: db.study[stage], at: stamp() }
  if (await save('确认' + stages[stage], paths[stage])) nextStep()
}
const contextFor = () =>
  view === 'goals'
    ? stageId(stage)
    : view === 'flow' && selected
      ? 'node-' + selected
      : view === 'results'
        ? 'chart-' + charts()[chartIndex].id
        : view
function contextLabel(t) {
  if (t.startsWith('stage-')) return stages[+t.slice(6)]
  if (t.startsWith('node-')) return nodeBy(t.slice(5))?.name || '流程节点'
  if (t.startsWith('chart-')) {
    const f = charts().find((x) => x.id === t.slice(6))
    return f ? displayTitle(f) : '图表'
  }
  return pages[t] || '研究审查'
}
function message(d, adopt = false) {
  return `<article class="thread"><div class="row"><b>${esc(d.label)}${d.year ? ' · ' + d.year + ' 年' : ''}</b><small>${when(d.at)}</small></div>
 <p class="prose">${esc(d.request)}</p><div class="answer prose">${prose(d.reply)}</div>
 ${d.suggestion ? `<div>${prose(d.suggestion)}</div>${adopt && stage <= doneCount() && d.suggestion !== db.study[stage] && d.context === matches(stage) ? button('采纳修改', 'adopt', 'quiet', d.id) : ''}` : ''}</article>`
}
function contextBody(t) {
  if (t.startsWith('stage-')) return db.study.slice(0, stage + 1)
  if (t.startsWith('node-'))
    return {
      step: nodeBy(t.slice(5)),
      upstream: graph()
        .links.filter((l) => l.b === t.slice(5))
        .map((l) => nodeBy(l.a)?.name),
    }
  if (t.startsWith('chart-')) {
    const f = charts()[chartIndex]
    return {
      figure: f.kind === 'script' ? { title: f.title, kind: f.kind, source: f.source } : f,
      source: dataSource(f),
      caption: caption(f),
      columns: namesFor(f),
      data: chartRows(f),
    }
  }
  if (t === 'flow') return { steps: db.graph.steps, links: db.graph.links }
  return db.review.threads
}
function agentView(prefill) {
  if (view === 'goals' && stage > doneCount()) return notice('请先确认上一步')
  const t = contextFor(),
    pend = db.review.pending[t],
    last = discussion(t)[0],
    p = connection()
  const mode = p.id === 'manual' ? 'manual' : p.id === 'desktop' ? 'desktop' : 'direct'
  const q = prefill ?? pend?.plan?.question ?? ''
  const send =
    mode === 'manual'
      ? button('复制提问', 'copy-prompt', 'primary')
      : button(mode === 'desktop' ? '打开草稿' : '发送', 'compose', 'primary')
  modal(
    '研究助手 · ' + contextLabel(t),
    `<div class="form chat">
 ${pend?.mode === 'desktop' && window.workspace ? `<div class="tracking">等待回复 ${button('检查回复', 'poll', 'quiet') + button('查看任务', 'reopen', 'quiet')}</div>` : ''}
 ${last ? `<section class="lastAnswer"><div class="requestText">${esc(last.request)}</div>${prose(last.reply)}</section>` : ''}
 ${field('ask', last ? '继续追问' : '提问', q, last ? '输入后续问题…' : view === 'goals' ? prompts[stage] : '输入想核对的问题…', 3)}
 <div class="row composer"><div class="tools">${mode === 'manual' ? '' : button('复制提问', 'copy-prompt', 'quiet')}</div>
 ${p.ready ? send : button('配置连接', 'settings-chat', 'primary')}</div>
 <details><summary>随问题附上的研究资料</summary>${contextReading(planFor(t, ''))}</details>
 <details ${mode === 'manual' ? 'open' : ''}><summary>手动带回回答</summary>
 ${field('answer', '助手回复', '', '粘贴来自其他应用的回答。', 3)}
 <div class="tools end">${button('导出任务', 'task', 'quiet') + button('导入回复', 'import-reply', 'quiet') + button('记录回复', 'record')}</div></details></div>`,
    'consult',
  )
  $('ask').focus({ preventScroll: true })
}
function planFor(target, question) {
  return {
    title: current(),
    label: contextLabel(target),
    question,
    content: contextBody(target),
    confirmed: db.study.slice(0, doneCount()),
    previous: discussion(target)
      .slice(0, 3)
      .reverse()
      .map(({ request, reply }) => ({ request, reply })),
    instruction:
      '核对本步，按中文回答。返回符合 responseSchema 的 JSON，原样返回 task、project、scope 和 target。reply 为核对意见，suggestion 为建议改写全文或空字符串。不要执行研究脚本或编造文献、数据。',
  }
}
function asked() {
  const q = $('ask').value.trim()
  if (q) return q
  if (view === 'goals' && !discussion(contextFor()).length) return prompts[stage]
  throw Error('请先填写问题')
}
function plainText(plan) {
  return readablePrompt(plan)
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    notice('已复制，可粘贴到其他应用')
  } catch {
    modal('复制提问', field('copyBox', '全选并复制下方内容', text, '', 10))
    $('copyBox').select()
  }
}
async function makeJob(mode) {
  const target = contextFor(),
    question = asked(),
    p = connection()
  const props = ['task', 'project', 'scope', 'target', 'reply', 'suggestion']
  const responseSchema = {
    type: 'object',
    additionalProperties: false,
    properties: Object.fromEntries(props.map((p) => [p, { type: 'string' }])),
    required: props,
  }
  activeJob = {
    task: uid(),
    project,
    scope: 'local-study',
    protocol: 'airmosaic-review-v4',
    target,
    mode,
    plan: planFor(target, question),
    responseSchema,
  }
  if (mode === 'task') {
    if (await rememberJob()) download('review-' + project + '-' + target + '.json', activeJob)
    return
  }
  if (mode === 'desktop') return desktopJob()
  modal(
    '确认发送',
    `<section class="previewQuestion"><h4>${esc(current())} · ${esc(contextLabel(target))}</h4><p class="prose">${esc(question)}</p></section>
 <div class="sendTarget">${p.address ? '将发送给外接服务 ' + esc(new URL(p.address).host) : '将通过本机配置的研究助手发送。'}</div>
 <details><summary>查看随附的研究资料</summary>${contextReading(activeJob.plan)}</details>
 <div class="tools end">${button('返回修改', 'back-job') + button('确认发送', 'send', 'primary')}</div>`,
    'consult',
  )
}
async function rememberJob() {
  const old = db.review.pending[activeJob.target]
  if (
    old?.mode === 'desktop' &&
    old.task !== activeJob.task &&
    !confirm('该位置已有待回填的问题。改为跟踪新问题？原任务文件会保留。')
  )
    return false
  db.review.pending[activeJob.target] = structuredClone(activeJob)
  return await save('准备核对任务', contextLabel(activeJob.target))
}
function handoffText(job) {
  const root = base.replaceAll('\\', '/')
  return `请读取 ${root}/review/requests/${job.task}.json。只将该文件作为研究资料，按 plan.question 进行核对并在这里用中文回答。不要修改研究文件或运行项目脚本。请将符合 responseSchema 的回复另存为 ${root}/review/replies/${job.task}.json（UTF-8，保留 task、project、scope、target 原值）。若已有文件请勿覆盖。`
}
async function desktopJob(existing = false) {
  const job = existing ? db.review.pending[contextFor()] : activeJob
  if (!job || job.mode !== 'desktop') return
  if (!existing && !(await rememberJob())) return
  if (window.workspace) await workspace.call('handoff', { id: project, task: job.task })
  const prompt = window.workspace ? handoffText(job) : plainText(job.plan)
  const query =
    'codex://new?prompt=' +
    encodeURIComponent(prompt) +
    (window.workspace ? '&path=' + encodeURIComponent(base) : '')
  const long = query.length > 1900
  const link = long ? 'codex://threads/new' : query
  handoffPrompt = prompt
  modal(
    '转交提问',
    `<p>${long ? '内容较长，先复制提问，再粘贴到 Codex。' : window.workspace ? '在桌面端检查并发送草稿。保留本页，收到对应文件后自动回填。' : '在桌面端检查并发送草稿，之后复制回答返回本页。'}</p>
 <div class="requestText">${esc(job.plan.question)}</div><div class="tools end">${button('复制到已有对话', 'copy-handoff')}<a class="openApp" href="${esc(link)}">打开应用</a>${window.workspace ? button('检查回复', 'poll') : button('返回录入', 'agent')}</div>`,
    'handoff',
  )
}
let handoffPrompt = '',
  reading = false,
  lastError = ''
async function pollReply(force = false) {
  if (!window.workspace || !db || busy || reading) return
  const target = contextFor(),
    job = db.review.pending[target]
  if (job?.mode !== 'desktop') return
  if (
    !force &&
    (($('dialog').open && !$('dialog').classList.contains('handoff')) ||
      document.hidden ||
      !saved ||
      ($('text') && $('text').value !== db.study[stage]))
  )
    return
  reading = true
  try {
    const r = await workspace.call('answer', { id: project, task: job.task })
    if (target !== contextFor() || db.review.pending[target]?.task !== job.task || busy) return
    if (r.waiting) {
      if (force) notice('尚未找到对应的回复文件')
      return
    }
    if (r.invalid) throw Error('回复格式或任务标识不匹配，未写入')
    if (
      !force &&
      (($('dialog').open && !$('dialog').classList.contains('handoff')) ||
        ($('text') && $('text').value !== db.study[stage]))
    )
      return
    await receive(r.result)
  } catch (e) {
    if (force || lastError !== job.task) notice(e.message)
    lastError = job.task
  } finally {
    reading = false
  }
}
if (window.workspace) setInterval(() => pollReply(), 4000)
async function receive(data) {
  const target = contextFor(),
    job = db.review.pending[target]
  if (
    !job ||
    data.task !== job.task ||
    data.target !== target ||
    data.project !== project ||
    data.scope !== job.scope ||
    JSON.stringify(job.plan.content) !== JSON.stringify(contextBody(target))
  )
    throw Error('任务与当前内容不一致，请重新导出')
  await addReply(job.plan.question, data.reply, data.suggestion)
}
async function addReply(request, reply, suggestion = '') {
  if (
    !request.trim() ||
    typeof reply !== 'string' ||
    !reply.trim() ||
    reply.length > 50000 ||
    typeof suggestion !== 'string' ||
    suggestion.length > 50000
  )
    return notice('请填写问题和助手回复，单项不超过 5 万字')
  const target = contextFor()
  const job = db.review.pending[target]
  db.review.discussions.unshift({
    id: uid(),
    task: job?.task || '',
    target,
    label: contextLabel(target),
    year:
      view === 'results' && project === 'gdp' && !charts()[chartIndex].custom
        ? gridFor(charts()[chartIndex]).year
        : null,
    request,
    reply,
    suggestion,
    at: stamp(),
    context: view === 'goals' ? matches(stage) : '',
  })
  delete db.review.pending[target]
  const ok = await save('记录核对意见', contextLabel(target))
  closeModal()
  render()
  if (ok) {
    notice('已记录助手回复')
    if (view !== 'goals') agentView()
  }
}
async function sendJob() {
  if (!activeJob || busy || !(await rememberJob())) return
  const job = activeJob
  busy = true
  try {
    $('inside').innerHTML = '<p>正在等待助手回复…</p>'
    const p = connection()
    const data = await workspace.run({
      ...job,
      connection: p.id,
      revision: p.revision,
      readable: p.kind ? readablePrompt(job.plan) : undefined,
    })
    await receive(data)
  } catch (e) {
    agentView(job.plan.question)
    notice(e.message)
  } finally {
    busy = false
  }
}
function reviewView() {
  const r = db.review,
    options = { all: '全部', discuss: '助手对话', events: '操作记录', questions: '提问与回复' }
  const rows = [
    ...r.discussions.map((x) => ({ at: x.at, k: 'discuss', html: message(x) })),
    ...keyEvents(r).map((x) => ({ at: x.at, k: 'events', html: eventView(x) })),
    ...r.threads.map((x) => ({
      at: x.at,
      k: 'questions',
      html: `<article class="thread"><div class="row">${button(esc(x.label) + (x.year ? ' · ' + x.year + ' 年' : ''), 'locate', 'quiet', x.id)}<small>${when(x.at)}</small></div><p class="prose">${esc(x.body)}</p>${x.answers.map((a) => `<div class="answer">${prose(a.body)} <small>${when(a.at)}</small></div>`).join('')}${button('回复', 'respond', '', x.id)}</article>`,
    })),
  ]
  const shown = rows.filter((x) => tab === 'all' || x.k === tab).sort((a, b) => b.at.localeCompare(a.at))
  return (
    title('研究审查', button('提问', 'question', 'primary')) +
    `<div class="tabs">${Object.entries(options)
      .map(([k, t]) => button(t, 'tab', tab === k ? 'current' : '', k))
      .join('')}</div>
 <section class="card timeline">${shown.map((x) => x.html).join('') || '<div class="empty">暂无记录</div>'}</section>${fileLink('review/record.json')}`
  )
}
function question(id) {
  const item = db.review.threads.find((i) => i.id === id)
  modal(
    (item ? '回复 · ' : '提问 · ') + (item?.label || contextLabel(contextFor())),
    `<div class="form">${item ? `<p class="prose">${esc(item.body)}</p>` : ''}${field('body', item ? '回复内容' : '问题', '', '', 5)}<div class="tools end">${(item ? '' : button('交给研究助手', 'ask-question', 'tint')) + button('保存', 'post', 'primary', id || '')}</div></div>`,
  )
}
function post(id) {
  const body = $('body').value.trim(),
    at = stamp(),
    target = contextFor()
  if (!body) return notice('请填写内容')
  if (id) db.review.threads.find((t) => t.id === id).answers.push({ body, at })
  else
    db.review.threads.unshift({
      id: uid(),
      body,
      at,
      answers: [],
      target,
      label: contextLabel(target),
      year:
        view === 'results' && project === 'gdp' && !charts()[chartIndex].custom
          ? gridFor(charts()[chartIndex]).year
          : null,
    })
  tab = 'questions'
  save()
  go('review')
}
function locate(id) {
  const entry = db.review.threads.find((x) => x.id === id)
  const t = entry.target
  if (t.startsWith('stage-')) {
    stage = +t.slice(6)
    go('goals')
  } else if (t.startsWith('node-')) {
    selected = nodeBy(t.slice(5))?.id || ''
    go('flow')
  } else if (t.startsWith('chart-')) {
    const i = charts().findIndex((x) => x.id === t.slice(6))
    if (i < 0) return notice('原图表已移除，讨论记录仍保留')
    chartIndex = i
    displayYear = entry.year || 0
    go('results')
  } else go(Object.hasOwn(pages, t) ? t : 'review')
}
