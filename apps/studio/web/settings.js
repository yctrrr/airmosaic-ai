let preferences = { profiles: [], selected: {}, cli: false },
  settingsBack = null,
  editProfile = null
const protocols = {
  chat: 'OpenAI 兼容 · Chat Completions',
  responses: 'OpenAI · Responses',
  dify: 'Dify · 对话应用',
}
function connection() {
  const id = preferences.selected[project] || 'manual'
  return preferences.profiles.find((p) => p.id === id) || { id, ready: id !== 'cli' || preferences.cli }
}
async function settingsRequest(op, body = {}) {
  if (!window.workspace) {
    const key = 'airmosaic-studio-example-assistant-' + project
    if (op === 'select' && ['desktop', 'manual'].includes(body.id)) localStorage.setItem(key, body.id)
    const mode = localStorage.getItem(key)
    preferences.selected[project] = mode === 'desktop' ? 'desktop' : 'manual'
    return
  }
  const next = await workspace.configure(op, { ...body, project })
  if (op !== 'test') preferences = next
}
let accountPoll = 0
async function inspectAccount(start = false) {
  const box = $('accountStatus')
  if (!box || !window.workspace || !preferences.cli) return
  clearTimeout(accountPoll)
  box.setAttribute('aria-busy', 'true')
  let state = 'unknown'
  try {
    const result = await workspace.configure(start ? 'login' : 'account', { project })
    state = result.state
  } catch {}
  if ($('accountStatus') !== box) return
  const label =
    {
      active: '已登录',
      'signed-out': '未登录',
      unknown: '状态未知',
      unavailable: '未启用',
      waiting: '等待浏览器登录',
      test: '测试环境',
    }[state] || '状态未知'
  box.removeAttribute('aria-busy')
  box.innerHTML = `<span class="accountState ${state === 'active' ? 'connected' : ''}">${label}</span><div class="tools">${state === 'signed-out' ? button('登录账户', 'settings-login', 'primary') : ''}${button('刷新状态', 'settings-check', 'quiet')}</div>`
  if (state === 'waiting')
    accountPoll = setTimeout(() => {
      if ($('accountStatus') === box && $('dialog').open) inspectAccount()
    }, 3000)
  if (state === 'unknown') notice('未能确认登录状态，请检查本机 CLI。')
}
async function settingsView(fromChat = false) {
  if (fromChat)
    settingsBack = {
      question: $('ask').value,
      answer: $('answer').value,
      expanded: $('answer').closest('details').open,
    }
  await settingsRequest('list')
  const currentId = connection().id
  function row(id, name, tip, custom = false) {
    const on = currentId === id
    return `<section class="provider ${on ? 'using' : ''}"><div><b>${esc(name)}</b><p>${esc(tip)}</p></div><div class="tools">${custom ? button('编辑', 'connection-edit', 'quiet', id) : ''}${on ? '<span class="inUse">使用中</span>' : button('选用', 'connection-select', '', id)}</div></section>`
  }
  const account = preferences.cli
    ? `<div class="row settingTitle"><h3>本机账户</h3><div id="accountStatus" role="status">正在检查登录状态…</div></div>${row('cli', 'Codex CLI', '通过已登录的账户获取回答，自动回填。')}`
    : ''
  const external = preferences.profiles
    .map((p) =>
      row(
        p.id,
        p.name,
        [p.model || 'Dify 对话应用', new URL(p.address).host, p.ready ? '' : '请重新填写密钥']
          .filter(Boolean)
          .join(' · '),
        true,
      ),
    )
    .join('')
  const others =
    row(
      'desktop',
      'Codex 桌面端',
      window.workspace ? '在桌面应用发送，按任务文件回填' : '在桌面应用发送，手动带回回复',
    ) + row('manual', '手动转交', '复制提问到其他应用，再粘贴回复')
  modal(
    '账户与 API',
    `<div class="settingsIntro">${esc(current())}<span>当前项目</span></div>${account}
 <div class="row settingTitle"><h3>API 连接</h3>${window.workspace ? button('＋ 添加 API', 'connection-new', 'tint') : ''}</div>
 ${external || `<p class="hint">${window.workspace ? '支持 Chat Completions、Responses 和 Dify 对话应用。' : '账户登录和 API 密钥仅在本机工作台管理。'}</p>`}
 <div class="row settingTitle"><h3>其他方式</h3></div>${others}
 <div class="tools end settingsEnd">${button(settingsBack !== null ? (settingsBack.plot ? '返回制图' : '返回提问') : '完成', settingsBack !== null ? 'connection-return' : 'close', 'primary')}</div>`,
    'settings',
  )
  if (preferences.cli) inspectAccount()
}
function settingsReturn() {
  const draft = settingsBack
  settingsBack = null
  if (draft?.plot) return openDrawing(draft.plot)
  agentView(draft?.question)
  if (draft && $('answer')) {
    $('answer').value = draft.answer
    $('answer').closest('details').open = draft.expanded || !!draft.answer || connection().id === 'manual'
  }
}
function editConnection(id) {
  const p = preferences.profiles.find((p) => p.id === id)
  editProfile = p
  const input = (key, title, placeholder, value = '') =>
    `<label>${title}<input autocomplete="off" type="text" id="${key}" placeholder="${esc(placeholder)}" value="${esc(value)}"></label>`
  modal(
    p ? '编辑 API 连接' : '添加 API 连接',
    `<div class="form">
 ${input('serviceName', '连接名称', '例如 课题组研究助手', p?.name)}
 <label>接口类型 ${select('providerKind', protocols, p?.kind || 'chat', '接口类型')}</label>
 ${input('endpoint', '服务地址', 'https://api.openai.com/v1', p?.address)}
 <small id="endpointHint"></small>
 ${input('modelName', '模型名称', '填写服务商提供的模型标识', p?.model)}
 <label>API 密钥<input id="serviceKey" type="password" spellcheck="false" autocomplete="new-password" maxlength="4096" placeholder="${p?.needsKey ? (p.ready ? '留空沿用已有密钥' : '请重新输入密钥') : '无需认证时可留空'}"></label>
 ${p?.needsKey ? '<label class="check"><input type="checkbox" id="forgetKey">清除已有密钥，改为无需凭据</label>' : ''}
 ${preferences.encrypted ? '<label class="check"><input type="checkbox" id="rememberKey">使用 Windows 账户加密保存新密钥</label>' : ''}
 <small>未勾选加密保存时，新密钥仅在本次服务运行期间有效。${p ? '此连接的修改会影响所有选用它的项目。' : ''}</small>
 <label class="check"><input type="checkbox" id="activate" ${!p || connection().id === id ? 'checked' : ''}>用于当前项目</label>
 <div class="tools end">${p ? button('删除', 'connection-remove', 'danger', id) : ''}${button('返回', 'settings-list') + button('保存并测试', 'connection-check') + button('保存', 'connection-save', 'primary')}</div>
 <small>测试只发送一句问候，可能消耗少量额度。</small></div>`,
    'settings',
  )
  updateEndpointHint()
}
function updateEndpointHint() {
  const kind = $('providerKind').value
  $('modelName').parentElement.hidden = kind === 'dify'
  $('endpoint').placeholder = kind === 'dify' ? 'https://api.dify.ai/v1' : 'https://api.openai.com/v1'
  $('endpointHint').textContent =
    '自动补全 ' +
    { dify: '/chat-messages', chat: '/chat/completions', responses: '/responses' }[kind] +
    '，本机服务可用 HTTP。'
}
async function storeConnection(test) {
  const fields = {
    id: editProfile?.id,
    revision: editProfile?.revision,
    kind: $('providerKind').value,
    name: $('serviceName').value.trim(),
    address: $('endpoint').value.trim(),
    model: $('modelName').value.trim(),
    key: $('serviceKey').value,
    clearKey: !!$('forgetKey')?.checked,
    remember: !!$('rememberKey')?.checked,
    activate: $('activate').checked,
  }
  if (fields.clearKey && fields.key) return notice('请清空密钥输入框或取消清除选项。')
  busy = true
  try {
    await settingsRequest('save', fields)
    const saved = preferences.profiles.find((x) => x.name === fields.name)
    $('serviceKey').value = ''
    if (test) {
      notice('连接已保存，正在测试…')
      try {
        await settingsRequest('test', { id: saved.id, revision: saved.revision })
      } catch (e) {
        editConnection(saved.id)
        notice('已保存。' + e.message)
        return
      }
    }
    await settingsView()
    notice(test ? '测试通过，已收到文字回复' : '连接已保存')
  } finally {
    busy = false
  }
}
async function handleSettings(k, v) {
  switch (k) {
    case 'settings-check':
      return inspectAccount()
    case 'settings-login':
      return inspectAccount(true)
    case 'settings':
      settingsBack = null
      return settingsView()
    case 'settings-list':
      return settingsView()
    case 'settings-chat':
      return settingsView(true)
    case 'connection-return':
      return settingsReturn()
    case 'connection-select':
      await settingsRequest('select', { id: v })
      await settingsView()
      notice('已更新当前项目的助手')
      return
    case 'connection-new':
    case 'connection-edit':
      return editConnection(v)
    case 'connection-save':
    case 'connection-check':
      return storeConnection(k === 'connection-check')
    case 'connection-remove':
      if (confirm('删除该连接及其密钥？使用此连接的项目将切换为手动转交。')) {
        await settingsRequest('remove', { id: v, revision: editProfile.revision })
        await settingsView()
      }
  }
}
