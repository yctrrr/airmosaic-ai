import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const out = 'web/'
const licenses = new Map()
async function pack(opts) {
  const result = await build({
    absWorkingDir: process.cwd(),
    ...opts,
    format: 'iife',
    target: 'es2020',
    metafile: true,
    bundle: true,
    write: false,
    minify: true,
    legalComments: 'inline',
  })
  for (const entry of Object.keys(result.metafile.inputs)) {
    if (!entry.startsWith('node_modules')) continue
    const pkg = entry
      .split('/')
      .slice(0, entry.startsWith('node_modules/@') ? 3 : 2)
      .join('/')
    if (licenses.has(pkg)) continue
    const license = fs.readdirSync(pkg).find((n) => /^licen[cs]e(\.md|\.txt)?$/i.test(n))
    if (!license) throw Error(pkg)
    licenses.set(pkg, fs.readFileSync(path.join(pkg, license), 'utf8'))
  }
  return result.outputFiles[0].text
}
const worker = await pack({ entryPoints: ['tools/worker.js'] })
const plots = await pack({
  globalName: 'PlotEngine',
  stdin: {
    contents:
      'export {plot,barX,barY,line,lineY,lineX,dot,ruleX,ruleY,text,cell,areaY,areaX,rect,rectY,rectX,tickX,tickY,boxX,boxY,link,frame} from "@observablehq/plot"; export {csvParseRows,tsvParseRows} from "d3-dsv"',
    resolveDir: process.cwd(),
  },
})
fs.writeFileSync(
  out + 'plot-vendor.js',
  plots +
    '\nconst drawingWorkerSource=' +
    JSON.stringify(worker) +
    ';\n/*\n' +
    [...licenses.entries()].map(([p, t]) => p + '\n' + t.replaceAll('*/', '* /')).join('\n') +
    '\n*/\n',
)
console.log('Bundled Plot + QuickJS with ' + licenses.size + ' license notices.')
