import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import {
  projectRoot,
  projects,
  entries,
  registry,
  areas,
  repo,
  scripts,
  prepareProjects,
} from './projects.mjs'
prepareProjects()
const fields = [...entries, 'script/workflow.json', 'result/charts.json', 'review/record.json']
const types = /\.(md|txt|csv|json|R|py|ps1|pdf|xlsx|docx|png|jpg|webp|svg|tif|geojson)$/i
function safe(where, dir = false) {
  const f = fs.lstatSync(where)
  if (
    f.isSymbolicLink() ||
    (dir ? !f.isDirectory() : !f.isFile()) ||
    path.relative(path.resolve(where), fs.realpathSync(where)) !== ''
  )
    throw Error('Invalid project file')
  return where
}
function list(base) {
  const entries = ['project.json', 'README.md']
  for (const a of areas) {
    for (const f of fs.readdirSync(safe(path.join(base, a), true), { withFileTypes: true })) {
      if (
        f.isFile() &&
        !f.name.startsWith('.') &&
        (types.test(f.name) || (a === 'script' && /^[a-f0-9-]{36}\.plot\.js$/.test(f.name))) &&
        !/(secret|password|credential|api[_-]?key|token|cookie)/i.test(f.name)
      )
        entries.push(a + '/' + f.name)
    }
  }
  return entries.map((file) => ({ file, size: fs.statSync(safe(path.join(base, file))).size }))
}
function load(base, id) {
  const read = (file) => fs.readFileSync(safe(path.join(base, file)), 'utf8').replace(/^\uFEFF/, '')
  const json = (f) => JSON.parse(read(f))
  const revision = fields
    .map((f) => fs.statSync(safe(path.join(base, f)), { bigint: true }).mtimeNs.toString())
    .join('-')
  const project = json('project.json')
  const study = entries.map(read)
  const state = { study, graph: json(fields[5]), figures: json(fields[6]), review: json(fields[7]) }
  const payload =
    id === 'air'
      ? {
          models: json('result/model_metrics.json'),
          caption: project.synthetic === true ? '合成站点样本' : '本机项目评价',
        }
      : { grids: [2022, 2023].map((y) => json('result/grid_' + y + '.json')) }
  return { state, project, payload, base, files: list(base), revision }
}
function update(base, id, input) {
  const original = load(base, id)
  if (original.revision !== input.revision) return false
  const s = input.state
  if (
    !Array.isArray(s.study) ||
    s.study.length !== 5 ||
    !s.study.every((t) => typeof t === 'string' && t.length <= 50000) ||
    !Array.isArray(s.graph?.steps) ||
    !Array.isArray(s.graph?.links) ||
    !Array.isArray(s.figures) ||
    !Array.isArray(s.review?.checks) ||
    !Array.isArray(s.review?.events)
  )
    throw Error('Invalid data')
  // Keep each user-saved script as an immutable, project-relative command file.
  const scripts = []
  for (const f of s.figures) {
    if (f.kind !== 'script' || !f.scriptFile) continue
    if (original.state.figures.some((prev) => prev.scriptFile === f.scriptFile && prev.code === f.code))
      continue
    if (
      typeof f.code !== 'string' ||
      f.code.length > 30000 ||
      typeof f.scriptFile !== 'string' ||
      !/^script\/[a-f0-9-]{36}\.plot\.js$/.test(f.scriptFile)
    )
      throw Error('Invalid figure script')
    const where = path.join(safe(path.join(base, 'script'), true), path.basename(f.scriptFile))
    if (fs.existsSync(where)) {
      if (fs.readFileSync(safe(where), 'utf8') !== f.code) throw Error('Figure script conflict')
    } else scripts.push({ where, code: f.code })
  }
  const bodies = [...s.study, ...[s.graph, s.figures, s.review].map((x) => JSON.stringify(x, null, 2))]
  const changes = fields
    .map((file, i) => ({ file, where: safe(path.join(base, file)), body: bodies[i] }))
    .filter((x) => fs.readFileSync(x.where, 'utf8') !== x.body)
  if (!changes.length) return true
  const history = path.join(base, '.history')
  if (!fs.existsSync(history)) fs.mkdirSync(history)
  safe(history, true)
  const folder = path.join(
    history,
    new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8),
  )
  fs.mkdirSync(folder)
  for (const c of changes) {
    c.previous = path.join(folder, c.file.replaceAll('/', '__'))
    fs.copyFileSync(c.where, c.previous, fs.constants.COPYFILE_EXCL)
    c.temp = path.join(folder, randomUUID() + '.tmp')
    fs.writeFileSync(c.temp, c.body, { flag: 'wx' })
  }
  const done = []
  try {
    for (const script of scripts) fs.writeFileSync(script.where, script.code, { flag: 'wx' })
    for (const c of changes) {
      fs.renameSync(c.temp, c.where)
      done.push(c)
    }
  } catch (e) {
    for (const c of done.reverse()) fs.copyFileSync(c.previous, c.where)
    throw e
  }
  return true
}
export async function disk(req, res, url) {
  const reply = (code, data) => {
    res.writeHead(code, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(JSON.stringify(data))
  }
  if (
    req.headers.origin !== 'http://' + req.headers.host ||
    req.method !== 'POST' ||
    req.headers['content-type'] !== 'application/json' ||
    req.headers['sec-fetch-site'] !== 'same-origin'
  )
    return reply(403, {})
  try {
    const buffers = []
    let n = 0
    for await (const b of req) {
      n += b.length
      if (n > 3000000) return reply(413, {})
      buffers.push(b)
    }
    const input = JSON.parse(Buffer.concat(buffers).toString('utf8'))
    const { id, file } = input
    if (!Object.hasOwn(projects, id)) return reply(404, {})
    const base = safe(path.join(projectRoot, projects[id]), true)
    if (url === 'disk/open') return reply(200, load(base, id))
    if (url === 'disk/handoff' || url === 'disk/answer') {
      const { task } = input
      if (
        typeof task !== 'string' ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(task)
      )
        return reply(404, {})
      const review = safe(path.join(base, 'review'), true)
      const pending = JSON.parse(fs.readFileSync(safe(path.join(review, 'record.json')), 'utf8')).pending
      const item = Object.values(pending).find(
        (x) =>
          x.task === task &&
          x.project === id &&
          x.protocol === 'airmosaic-review-v4' &&
          x.scope === 'local-study' &&
          x.mode === 'desktop',
      )
      if (!item) return reply(404, {})
      const question = path.join(review, 'requests'),
        answers = path.join(review, 'replies')
      if (url === 'disk/handoff') {
        for (const dir of [question, answers]) {
          if (!fs.existsSync(dir)) fs.mkdirSync(dir)
          safe(dir, true)
        }
        const dest = path.join(question, task + '.json'),
          body = JSON.stringify(item, null, 2)
        if (!fs.existsSync(dest)) fs.writeFileSync(dest, body, { flag: 'wx' })
        else if (fs.readFileSync(safe(dest), 'utf8') !== body) return reply(409, {})
        return reply(200, { ok: true })
      }
      if (!fs.existsSync(answers)) return reply(200, { waiting: true })
      const src = path.join(safe(answers, true), task + '.json')
      if (!fs.existsSync(src)) return reply(200, { waiting: true })
      if (fs.statSync(safe(src)).size > 400000) return reply(413, {})
      try {
        const result = JSON.parse(fs.readFileSync(src, 'utf8').replace(/^\uFEFF/, ''))
        if (
          result.task !== task ||
          result.target !== item.target ||
          result.project !== id ||
          result.scope !== item.scope ||
          typeof result.reply !== 'string' ||
          !result.reply.trim() ||
          result.reply.length > 50000 ||
          typeof (result.suggestion ?? '') !== 'string' ||
          (result.suggestion || '').length > 50000
        )
          return reply(200, { invalid: true })
        return reply(200, {
          result: {
            task,
            scope: item.scope,
            project: id,
            target: item.target,
            reply: result.reply,
            suggestion: result.suggestion || '',
          },
        })
      } catch {
        return reply(200, { invalid: true })
      }
    }
    if (url === 'disk/save') {
      if (!update(base, id, input)) return reply(409, {})
      const { revision, files } = load(base, id)
      return reply(200, { revision, files })
    }
    if (
      url === 'disk/folder' &&
      [...areas, ''].includes(input.area) &&
      process.platform === 'win32' &&
      !process.argv.includes('--test')
    ) {
      const folder = safe(path.join(base, input.area), true)
      spawn('explorer.exe', [folder], { windowsHide: true, stdio: 'ignore' }).unref()
      return reply(200, {})
    }
    if (url === 'disk/file') {
      let where
      if (input.doc === true && registry.some((row) => row.slice(2).includes(file)))
        where = safe(path.join(repo, file))
      else if (input.doc === true && file === path.basename(scripts[id]))
        where = safe(path.join(repo, scripts[id]))
      else if (list(base).some((t) => t.file === file)) where = safe(path.join(base, file))
      if (!where) return reply(404, {})
      const size = fs.statSync(where).size
      if (size > 100000000) return reply(413, {})
      res.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Length': size,
      })
      return fs
        .createReadStream(where)
        .on('error', () => res.destroy())
        .pipe(res)
    }
    reply(404, {})
  } catch (e) {
    reply(422, { message: '无法读取或保存项目，请检查项目文件及其格式。' })
  }
}
