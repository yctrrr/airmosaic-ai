# AirMosaic Studio · Visualization workbench (testing)

**English** | [中文](README_ZH.md)

Try study design, workflow editing, figures and review with two synthetic examples. The PM₂.₅ example summarizes 480 station-days. The GDP example covers two years of fictional county grids. Confirming a workflow step does not start a download, fit or simulation.

## Run locally

Use Node.js 20+ and npm. From the repository root, install the locked dependencies and build the plotting component before first use and after dependency changes.

```sh
cd apps/studio
npm ci --ignore-scripts
npm run build
npm start
```

Open the [local workbench](http://127.0.0.1:4888/). Windows users can also double-click [start.cmd](start.cmd) after building. Press Ctrl+C to stop. Set `AIRMOSAIC_STUDIO_PORT` in your terminal to use a different port. The service listens only on loopback.

1. Select a project and enter the topic. Review it with an assistant or bring back an answer manually. Confirm each stage through prior research, question, data and objectives. Changes invalidate downstream confirmations.
2. Insert a workflow template or connect steps yourself. Edit the method, inputs, assumptions, script, expected outputs and acceptance criteria. Open the linked methods, skills and example scripts for reference.
3. Review figures or open the plotting assistant to choose a table, edit a script and preview a plot. Check the title and units before saving. Export SVG, PNG or CSV. Table imports support up to 3,000 rows.
4. Ask a question from a figure. Review milestones and replies and follow the link back to the figure.

## Local storage and assistants

On first use, Studio creates two sample projects and leaves existing directories untouched. The default root is `%LOCALAPPDATA%/AirMosaic/Studio` on Windows and `~/.local/share/AirMosaic/Studio` elsewhere. Projects live in `projects/` and connection settings in `settings/`. Each project has `study/`, `literature_search/`, `data/`, `script/`, `result/` and `review/`. Saved changes retain prior files in the project's `.history/`.

To use existing Studio projects, set `AIRMOSAIC_STUDIO_PROJECTS` to an absolute directory outside the checkout before starting. It must contain both `0002_china_daily_pm25` and `0003_gridded_gdp` in the [Studio project format](server/projects.mjs). Edits write back to those projects. Try a copy first. Generic research output folders are unsupported.

Manual handoff is available by default. Settings supports Chat Completions, Responses and Dify. With Codex CLI installed, run `npm start -- --codex` to enable the local integration. Review the destination and context before sending. Plot requests include field names, the first three example rows and possibly an existing script. Testing a connection sends a request and may incur costs. New keys stay in memory by default. Windows users can opt into account-bound encryption. Keep private projects, project exports, reviews and settings out of shared packages.

## Preview and share synthetic examples

From this directory, run `npm run preview` and open the [static preview](http://127.0.0.1:4889/). Changes stay in the browser. Local project and assistant endpoints are disabled.

Use Python 3.10+ to create a new static archive. Only share the reviewed ZIP. The packager includes only the page, styles, synthetic examples and browser scripts.

```sh
python tools/share.py AirMosaic-Studio.zip
```

## Verify

Run `npm test` after building. With Python Playwright and Chromium installed, run the browser checks and plotting example from this directory. Tests use temporary projects and local mock replies. Plot scripts run in a separate QuickJS environment.

```sh
python tests/browser.py
python tools/draw.py --script tools/monthly-error.plot.js --dataset months --out monthly.svg
```

See [glyphs.js](web/glyphs.js) for icon licenses. The [build script](tools/build.mjs) embeds license notices for Observable Plot, QuickJS and their bundled dependencies in the browser component.
