# AirMosaic Studio · 可视化工作模块测试

[English](README.md) | **中文**

用两个合成示例试用从研究目标、流程设计到图表和审查的工作台。PM₂.₅ 示例含 480 个站点日的汇总指标，人均 GDP 示例含两年的虚拟县域格点。流程图用于设计研究，确认步骤不会启动下载、训练或模型计算。

## 本机启动

需要 Node.js 20 或以上版本及 npm。在仓库根目录运行以下命令。首次使用或依赖变化后需要安装依赖并构建制图组件。

```sh
cd apps/studio
npm ci --ignore-scripts
npm run build
npm start
```

打开 [本机工作台](http://127.0.0.1:4888/)。Windows 用户构建后也可双击 [start.cmd](start.cmd)。按 Ctrl+C 停止。若端口被占用，可在当前终端设置 `AIRMOSAIC_STUDIO_PORT`。服务只监听本机回环地址。

1. 选项目，填写研究话题。通过「与助手核对」带回一条回复，确认后依次梳理现有研究、问题、数据基础和目标。上游内容改变后要重新核对。
2. 在「研究流程」插入模板或自行连线。点击节点设置方法、输入、参数、脚本、预期输出和验收条件。可打开对应的 Method 和 Skill。示例脚本供阅读。
3. 在「结果展示」查看图表，或点「AI 制图」选择表格、编辑脚本并预览。检查标题和单位后保存，可导出 SVG、PNG 和 CSV。导入表格限 3,000 行。
4. 在图表上提问。「研究审查」保留关键操作和提问与回复，可以返回相关图表。

## 存储与助手

本机版首次在个人目录初始化两个示例，已有同名项目保持原样。Windows 默认根目录为 `%LOCALAPPDATA%/AirMosaic/Studio`，其他平台为 `~/.local/share/AirMosaic/Studio`。项目存放在 `projects/`，连接设置单独存放在 `settings/`。项目内的 `study/`、`literature_search/`、`data/`、`script/`、`result/` 和 `review/` 分别保存设计、文献、数据、流程与脚本、结果和审查。修改前的文件保存在项目的 `.history/`。

如需接入已有 Studio 项目，在启动前将 `AIRMOSAIC_STUDIO_PROJECTS` 设为仓库外的绝对路径。该目录必须已有兼容的 `0002_china_daily_pm25` 和 `0003_gridded_gdp` 两个子目录，结构见 [项目初始化代码](server/projects.mjs)。编辑会写回选中的项目，试用时可先使用副本。普通科研结果目录不能直接用作 Studio 项目。

默认可手动转交提问。右上角「设置」支持 Chat Completions、Responses 和 Dify。若已安装 Codex CLI，可用 `npm start -- --codex` 启用本机接口。发送前核对服务地址和附带的项目内容，制图请求会包含字段、前三行示例和可能已有的脚本。测试连接也会发出请求，可能计费。新密钥默认仅在服务运行期间留存，Windows 可选账户加密保存。切勿分享私人项目、项目导出文件、审查记录或设置目录。

## 仅展示合成示例

在本目录执行 `npm run preview`，打开 [静态预览](http://127.0.0.1:4889/)。改动只保存在当前浏览器。预览不提供本机项目或助手服务接口。

用 Python 3.10+ 生成供分享的静态包。请指定一个新文件，仅分发核对过的压缩包。生成器只打包页面、样式、合成数据和浏览器脚本。

```sh
python tools/share.py AirMosaic-Studio.zip
```

## 验证

构建后运行 `npm test`。装有 Python Playwright 和 Chromium 时，可在本目录执行以下浏览器检查和命令行制图示例。测试使用隔离的临时项目和本机模拟回复。制图脚本在独立的 QuickJS 环境中运行。

```sh
python tests/browser.py
python tools/draw.py --script tools/monthly-error.plot.js --dataset months --out monthly.svg
```

界面图标授权见 [glyphs.js](web/glyphs.js)。[构建脚本](tools/build.mjs)将 Observable Plot、QuickJS 及依赖的许可声明写入浏览器制图组件。
