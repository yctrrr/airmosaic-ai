// Only the two Studio project formats are supported. Never scan other studies.
import fs from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const repo = fileURLToPath(new URL('../../../', import.meta.url))
export const projects = { air: '0002_china_daily_pm25', gdp: '0003_gridded_gdp' }
export const entries = [
  'study/topic.md',
  'literature_search/synthesis.md',
  'study/question.md',
  'data/basis.md',
  'study/objectives.md',
]
export const areas = ['study', 'literature_search', 'data', 'script', 'result', 'review']
export const scripts = {
  air: 'workflows/ml_regression/examples/compact_spatial_regression.py',
  gdp: 'skills/model/01_socioeconomic_natural_change/gridded-gdp/scripts/run_gdp.R',
}
const sampleFile = fs.readFileSync(new URL('../web/sample.js', import.meta.url), 'utf8')
if (!sampleFile.startsWith('const sample=')) throw Error('Unexpected sample format')
const sample = JSON.parse(sampleFile.slice('const sample='.length))
export const registry = sample.registry
const defaultRoot = path.join(
  process.env.LOCALAPPDATA || path.join(homedir(), '.local', 'share'),
  'AirMosaic',
  'Studio',
)
const testing = process.argv.includes('--test')
const testRoot = process.env.AIRMOSAIC_STUDIO_TEST_ROOT
if (testing && !testRoot) throw Error('Tests require a disposable root')

function outsideRepo(dir) {
  if (!dir || !path.isAbsolute(dir)) throw Error('Use an absolute directory outside the checkout')
  // Check the nearest existing ancestor before creating any files through a junction.
  let parent = path.resolve(dir)
  while (!fs.existsSync(parent)) {
    if (parent === path.dirname(parent)) throw Error('Storage volume unavailable')
    parent = path.dirname(parent)
  }
  const dest = path.resolve(fs.realpathSync(parent), path.relative(parent, dir))
  const rel = path.relative(fs.realpathSync(repo), dest)
  if (!(rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel))) {
    throw Error('Choose a storage directory outside the checkout')
  }
  return dest
}

export const profileRoot = outsideRepo(
  testing ? path.join(testRoot, 'mock-profile') : path.join(defaultRoot, 'settings'),
)
const existing = !testing && process.env.AIRMOSAIC_STUDIO_PROJECTS
export const projectRoot = outsideRepo(
  existing || (testing ? path.join(testRoot, 'test-projects') : path.join(defaultRoot, 'projects')),
)

export function prepareProjects() {
  if (existing) {
    for (const name of Object.values(projects)) {
      if (!fs.existsSync(path.join(projectRoot, name, 'project.json'))) {
        throw Error('Expected two existing Studio projects. No projects created.')
      }
    }
    return
  }
  fs.mkdirSync(projectRoot, { recursive: true, mode: 0o700 })
  for (const [id, name] of Object.entries(projects)) {
    const dir = path.join(projectRoot, name)
    if (fs.existsSync(dir)) continue
    fs.mkdirSync(dir, { mode: 0o700 })
    for (const area of areas) fs.mkdirSync(path.join(dir, area))
    const write = (file, data) =>
      fs.writeFileSync(
        path.join(dir, file),
        typeof data === 'string' ? data : JSON.stringify(data, null, 2),
        { flag: 'wx', mode: 0o600 },
      )
    write('project.json', {
      schema_version: 1,
      display_number: name.slice(0, 4),
      directory_name: name,
      project_id: name.slice(5),
      title: sample.title[id],
      status: 'topic_review',
      synthetic: true,
    })
    write('README.md', '# ' + sample.title[id] + '\n\n合成示例，仅供工作台测试。\n')
    entries.forEach((file, i) => write(file, i ? '' : sample.topics[id]))
    write('data/sources.json', { synthetic: true, source: 'AirMosaic Studio 合成示例' })
    write('script/workflow.json', { steps: [], links: [], offset: { x: 0, y: 0, k: 1 }, binding: '' })
    write('review/record.json', {
      discussions: [],
      events: [],
      checks: [],
      pending: {},
      threads: [],
      icons: {},
    })
    write('result/charts.json', [])
    if (id === 'air') write('result/model_metrics.json', sample.models)
    else for (const grid of sample.grids) write('result/grid_' + grid.year + '.json', grid)
  }
}
