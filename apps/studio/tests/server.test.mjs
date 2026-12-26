import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))

async function start(t, ...opts) {
  const place = await mkdtemp(path.join(tmpdir(), 'studio-check-'))
  const child = spawn(process.execPath, ['server/serve.mjs', '--test', ...opts], {
    cwd: root,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, AIRMOSAIC_STUDIO_PORT: '0', AIRMOSAIC_STUDIO_TEST_ROOT: place },
  })
  t.after(async () => {
    if (child.exitCode === null) {
      const closed = once(child, 'close')
      child.kill()
      await closed
    }
    if (path.dirname(place) === path.resolve(tmpdir()) && path.basename(place).startsWith('studio-check-'))
      await rm(place, { recursive: true, force: true })
  })
  const chunk = await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(() => null)])
  assert.ok(chunk, 'server failed to start')
  const url = chunk[0].toString().trim()
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/$/)
  const get = (name) => fetch(url + name)
  const post = (name, data = {}, origin = url.slice(0, -1)) =>
    fetch(url + name, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify(data),
    })
  return { get, post, place }
}

test('static view has no local API or project state', async (t) => {
  const { get, post, place } = await start(t, '--showcase')
  const html = await (await get('')).text()
  assert.doesNotMatch(html, /web\/local\.js/)
  for (const [, file] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const res = await get(file)
    assert.equal(res.status, 200, file)
    await res.arrayBuffer()
  }
  for (const file of ['web/local.js', 'server/serve.mjs', 'package.json', 'agent/status'])
    assert.equal((await get(file)).status, 404)
  assert.equal((await post('disk/open', { id: 'air' })).status, 404)
  assert.deepEqual(await readdir(place), [])
})

test('editable view keeps synthetic studies separate and protects revisions', async (t) => {
  const { get, post } = await start(t)
  assert.match(await (await get('')).text(), /web\/local\.js/)
  assert.equal((await post('disk/open', { id: 'air' }, 'https://example.org')).status, 403)
  assert.equal((await post('disk/open', { id: 'other' })).status, 404)
  assert.equal((await post('disk/file', { id: 'air', file: '../package.json' })).status, 404)
  const open = async (id) => (await post('disk/open', { id })).json()
  const air = await open('air'),
    gdp = await open('gdp')
  assert.equal(air.payload.models.length, 6)
  assert.ok(air.payload.models.every((m) => m.n === 480 && m.months.length === 12))
  assert.equal(gdp.payload.grids.length, 2)
  assert.ok(gdp.payload.grids.every((g) => g.synthetic && g.values.length === 800))
  assert.ok(air.project.synthetic && gdp.project.synthetic)
  const data = { id: 'air', state: air.state, revision: air.revision }
  data.state.study[0] = 'Edited topic'
  assert.equal((await post('disk/save', data)).status, 200)
  assert.equal((await post('disk/save', data)).status, 409)
  assert.equal((await open('air')).state.study[0], 'Edited topic')
  assert.deepEqual((await open('gdp')).state, gdp.state)
  const sample = JSON.parse(
    (await readFile(path.join(root, 'web/sample.js'), 'utf8')).slice('const sample='.length),
  )
  for (const row of sample.registry)
    for (const file of row.slice(2)) {
      const res = await post('disk/file', { id: 'air', doc: true, file })
      assert.equal(res.status, 200, file)
      assert.ok((await res.text()).length > 30)
    }
  for (const [id, file] of [
    ['gdp', 'run_gdp.R'],
    ['air', 'compact_spatial_regression.py'],
  ])
    assert.equal((await post('disk/file', { id, file, doc: true })).status, 200)
  assert.equal((await post('disk/file', { id: 'air', doc: true, file: 'README_ZH.md' })).status, 404)
  assert.equal(
    (
      await post('agent/save', {
        project: 'air',
        kind: 'chat',
        model: 'test',
        name: 'fixture',
        address: 'https://example.org',
      })
    ).status,
    400,
  )
})
