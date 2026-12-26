function replaceGraph(fn) {
  if (!graph().steps.length || confirm('替换当前流程图？可通过撤销恢复。')) {
    closeModal()
    fn()
  }
}
async function action(k, v) {
  if (busy) return notice('请等待当前操作完成')
  if (k === 'close') {
    if (settingsBack !== null && $('dialog').classList.contains('settings')) return settingsReturn()
    closeModal()
    return
  }
  if (k === 'reload') return openProject(project)
  if (!db) return
  const edited = view === 'goals' && $('text')?.value !== db.study[stage]
  if (edited && !(await draft()) && k !== 'export' && k !== 'sync') return
  if (edited) render()
  if (k.startsWith('settings') || k.startsWith('connection-')) return handleSettings(k, v)
  if (k.startsWith('draw-')) return drawAction(k, v)
  switch (k) {
    case 'menu':
      document.body.classList.toggle(innerWidth < 900 ? 'menu' : 'collapsed')
      break
    case 'project':
      document.body.classList.remove('menu')
      if (project !== v) await openProject(v)
      break
    case 'page':
      go(v)
      break
    case 'files':
      await listFiles(v)
      break
    case 'explore':
      await workspace.call('folder', { id: project, area: v })
      break
    case 'file':
    case 'doc':
      if ($('nodeName') && !applyStep(selected)) return
      await showFile(v, k === 'doc')
      break
    case 'source-script':
      if (window.workspace)
        await showFile(project === 'air' ? 'compact_spatial_regression.py' : 'run_gdp.R', true)
      break
    case 'file-save':
      download(viewed.file.split('/').pop(), viewed.blob)
      break
    case 'sync':
      if (saved) {
        await listFiles(folder)
        break
      }
    case 'export':
      download('airmosaic-' + project + '.json', { project, scope, state: db })
      break
    case 'icons':
      iconsView()
      break
    case 'hide-icons':
      for (const key in pages) $('ico-' + key).value = 'none'
      break
    case 'save-icons':
      for (const key in pages) {
        const t = $('ico-' + key).value
        db.review.icons[key] = t === 'none' ? '' : t
      }
      save()
      closeModal()
      render()
      break
    case 'stage':
      stage = +v
      render()
      break
    case 'draft':
      if (await saveQueue) notice('草稿已保存')
      render()
      break
    case 'next':
      if (confirmed(stage)) nextStep()
      else agentView()
      break
    case 'agent':
      agentView()
      break
    case 'task':
      await makeJob('task')
      break
    case 'compose':
      await makeJob(connection().id === 'desktop' ? 'desktop' : 'direct')
      break
    case 'back-job':
      agentView(activeJob.plan.question)
      break
    case 'copy-prompt':
      await copyText(plainText(planFor(contextFor(), asked())))
      break
    case 'ask-question':
      agentView($('body').value)
      break
    case 'handoff':
    case 'reopen':
      await desktopJob(k === 'reopen')
      break
    case 'poll':
      await pollReply(true)
      break
    case 'copy-handoff':
      await copyText(handoffPrompt)
      break
    case 'send':
      await sendJob()
      break
    case 'import-reply':
      $('reply').click()
      break
    case 'record':
      await addReply(asked(), $('answer').value)
      break
    case 'adopt': {
      const d = db.review.discussions.find((d) => d.id === v)
      if (d.context !== matches(stage)) return notice('内容已更新，请重新核对')
      setText(d.suggestion)
      save('采纳建议', stages[stage])
      render()
      notice('已更新草稿，请核对修订后的内容')
      break
    }
    case 'confirm':
      await approve()
      break
    case 'tab':
      tab = v
      render()
      break
    case 'question':
      question()
      break
    case 'respond':
      question(v)
      break
    case 'post':
      post(v)
      break
    case 'locate':
      locate(v)
      break
    case 'add':
      addNode()
      break
    case 'child':
      if ($('nodeName') && !applyStep(v)) return
      addNode(v)
      break
    case 'edit':
      editNode(v)
      break
    case 'edit-agent':
      if (applyStep(v)) agentView()
      break
    case 'apply':
      applyStep(v)
      break
    case 'remove':
      if (confirm('删除这一步及其连线？')) {
        closeModal()
        change('删除步骤', () => {
          graph().steps = graph().steps.filter((s) => s.id !== v)
          graph().links = graph().links.filter((l) => l.a !== v && l.b !== v)
          selected = ''
        })
      }
      break
    case 'unlink':
      change('移除连接', () => graph().links.splice(+v, 1))
      break
    case 'zoom':
      zoom(+v)
      break
    case 'fit':
      fit()
      break
    case 'layout':
      change('自动排列', layout)
      fit()
      break
    case 'undo':
    case 'redo':
      undo(k === 'redo')
      break
    case 'template':
      replaceGraph(template)
      break
    case 'flow-menu':
      flowMenu()
      break
    case 'import-flow':
      $('flowFile').click()
      break
    case 'export-flow':
      download(project + '-workflow.json', graph())
      break
    case 'clear':
      replaceGraph(() =>
        change('清空流程', () => {
          db.graph = blankGraph()
          selected = ''
        }),
      )
      break
    case 'bind':
      bind()
      break
    case 'bound':
      graph().binding = matches(4)
      save('核对流程与目标')
      closeModal()
      render()
      break
    case 'chart':
      chartIndex = +v
      displayYear = 0
      render()
      break
    case 'edit-chart':
      if (charts()[chartIndex].kind === 'script') renamePlot()
      else chartConfig(chartIndex)
      break
    case 'new-chart':
      chartConfig(-1)
      break
    case 'store-chart':
      storeChart()
      break
    case 'drop-chart':
      if (confirm('删除图表配置？原数据会保留。')) {
        db.figures = charts().filter((_, i) => i !== editing)
        resetCharts()
        save('移除图表')
        closeModal()
        render()
      }
      break
    case 'chart-export':
      exportOptions()
      break
    case 'csv':
    case 'svg':
      await exportChart(k)
      break
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]')
  if (!b || b.disabled) return
  action(b.dataset.do, b.dataset.value || '').catch((e) => notice(e.message))
})
document.addEventListener('input', (e) => {
  if (e.target.id !== 'text') return
  if (e.target.value !== db.study[stage]) {
    status('草稿未保存')
    const b = document.querySelector('.progressActions .primary')
    b.dataset.do = 'agent'
    b.textContent = '与助手核对'
  } else {
    status(saved ? (window.workspace ? '已写入项目' : '已保存在浏览器') : '尚未保存')
  }
})
document.addEventListener('change', async (e) => {
  const { id, value } = e.target
  try {
    if (id === 'providerKind') updateEndpointHint()
    if (id === 'method') $('docs').innerHTML = docsFor(value)
    if (id === 'related') $('relatedLink').innerHTML = value ? fileLink(value) : ''
    if (id === 'sourceKind' || id === 'kind') toggleChart()
    if (id === 'year') {
      displayYear = +value
      render()
    }
    if (id === 'metric') {
      const arr = charts()
      arr[chartIndex].metric = value
      db.figures = arr
      save()
      render()
    }
    if (id === 'flowFile' || id === 'reply') {
      const f = e.target.files[0]
      e.target.value = ''
      if (!f) return
      if (f.size > 2000000) throw Error('文件过大')
      const data = JSON.parse(await f.text())
      if (id === 'reply') await receive(data)
      else {
        const g = readGraph(data)
        replaceGraph(() => {
          change('导入流程', () => {
            db.graph = g
            selected = ''
          })
          fit()
        })
      }
    }
  } catch (e) {
    notice(
      e instanceof SyntaxError ? '文件格式无法识别，请检查是否选择了对应的任务或流程文件。' : e.message,
    )
  }
})
$('shade').onclick = () => document.body.classList.remove('menu')
window.addEventListener('beforeunload', (e) => {
  if (view === 'goals' && $('text') && $('text').value !== db.study[stage]) {
    e.preventDefault()
    e.returnValue = ''
  }
})
openProject(project)
  .then(() => {
    if (db && new URLSearchParams(location.search).get('settings') === '1') {
      history.replaceState(null, '', location.pathname + location.hash)
      return settingsView()
    }
  })
  .catch((e) => notice(e.message))
window.addEventListener('hashchange', async () => {
  const [id, where] = location.hash.slice(1).split('/')
  if (!['air', 'gdp'].includes(id) || !Object.hasOwn(pages, where) || busy) return
  if (!(await draft())) return
  if (id !== project) await openProject(id)
  if (project === id) go(where)
})
