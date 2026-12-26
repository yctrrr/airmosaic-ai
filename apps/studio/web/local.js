if (location.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(location.hostname)) {
  window.workspace = {
    async call(op, data = {}, raw = false) {
      const r = await fetch('/disk/' + op, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!r.ok)
        throw Error(
          {
            409: '项目已在其他窗口更改。请先导出未保存内容，再刷新页面。',
            413: '文件过大，请通过项目目录查看。',
            404: '项目文件不可用。',
          }[r.status] || '项目文件读写失败，请检查路径或文件格式。',
        )
      return raw ? r.blob() : r.json()
    },
    async configure(op, body) {
      const r = await fetch('/agent/' + op, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!r.ok)
        throw Error((await r.json().catch(() => null))?.error || '助手设置不可用，请重新启动本机工作台。')
      return r.json()
    },
    async run(job) {
      const r = await fetch('/agent/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(job),
      })
      const data = await r.json()
      if (!r.ok) throw Error(data.error || '未能生成回复。')
      return data
    },
  }
}
