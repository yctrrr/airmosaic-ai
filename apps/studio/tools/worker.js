import variant from '@jitl/quickjs-singlefile-browser-release-sync'
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core'
// One fresh virtual machine per drawing. Do not expose browser/host functions.
self.onmessage = async ({ data: { code, rows, library } }) => {
  try {
    const engine = await newQuickJSWASMModuleFromVariant(variant)
    const end = Date.now() + 1200
    const raw = engine.evalCode(
      '"use strict";\nconst rows=JSON.parse(' +
        JSON.stringify(JSON.stringify(rows)) +
        ');\nconst Plot=(' +
        library +
        ')();\n' +
        code +
        '\n;JSON.stringify(Plot.result())',
      {
        memoryLimitBytes: 24 * 1024 * 1024,
        maxStackSizeBytes: 384 * 1024,
        shouldInterrupt: () => Date.now() > end,
      },
    )
    if (typeof raw !== 'string' || raw.length > 1200000) throw Error('绘图输出过大，请先汇总')
    self.postMessage({ spec: JSON.parse(raw) })
  } catch (e) {
    self.postMessage({ error: String(e?.message || e).slice(0, 240) })
  }
}
