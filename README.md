# Outline Lens v1.0.1

**Jump to a heading in the answer you’re reading.** Outline Lens adds a small outline button to each chat pane in Codex Desktop. It runs through [Codex Script Loader](https://github.com/JHees/codex-script-loader) and keeps the built-in conversation navigator available.

[简体中文](#简体中文) · [Release notes / 更新说明](https://github.com/whywhybe/outline-lens/releases/tag/v1.0.1) · [Development](#development)

## Install

1. Start Codex Desktop through Codex Script Loader. For multiple windows, use a Loader build that supports project chat windows.
2. Download [**outline-lens-1.0.1.zip**](https://github.com/whywhybe/outline-lens/releases/download/v1.0.1/outline-lens-1.0.1.zip). If building locally, find it in `dist/`. Source code archives are for developers.
3. In the Loader plugin manager, choose installation from a local ZIP. Verify **Outline Lens**, ID `local.outline-lens`, version `1.0.1`, and the single permission `dom`. Install and enable it.
4. Open a completed answer with headings and click the list icon in the chat title bar. Each pane has its own button. Long titles truncate to leave room for the controls.

Upgrading from an earlier version? Install the ZIP over the existing plugin with the same ID. If needed, reload only Outline Lens. You can disable or remove it from the plugin manager.

## Reading a long answer

| Action | Result |
| --- | --- |
| Hover for 200 ms or click the list icon | Preview the outline or keep it open until dismissed |
| Select a heading | Jump within that pane and highlight the section |
| Pin the panel | Keep it open while reading and jumping |
| Lock the answer | Keep the same answer’s headings while scrolling past other answers |
| Expand or collapse a branch | Show or hide its subheadings |
| Use ↑, ↓, Home, End and Enter | Navigate and select headings from the keyboard |

Pin and lock work independently in each pane. Close the panel to reset both. Press Esc to dismiss a temporary outline. Long outlines scroll inside a compact, opaque panel that overlays the upper-right corner. The panel follows the light or dark theme. Controls follow the Codex interface language, with English as the fallback. Headings stay in their original language.

## Compatibility and privacy

Tested on Windows with a multi-window build of Codex Script Loader (commit `c5007ed`). Other platforms are unverified. This is an independent plugin. The Loader and Codex Desktop are separate installations.

- Outline Lens reads rendered final-answer headings and uses conversation and row identifiers to locate a locked answer. It makes no network requests, writes no chat content to storage and needs no separate background program.
- Heading detection depends on the Codex markup. Returning to a virtualized answer relies on private React row metadata that may change after a client update. If the target has changed, reopen the outline and select a heading again.
- An unfinished answer or a response without headings may show an empty outline. The button waits for the native title bar to appear and never floats over the transcript. If it stays hidden, check that the pane and toolbar are visible and the Loader is active in that window.

## License

**MIT + NO CLAUDE (MITNC-1.0)** · Copyright (c) 2026 whywhybe. This is a source-available license. It excludes Anthropic and the other parties specified in Section 2. Independent users may use their chosen tools for their own non-Anthropic purposes. Keep the license notice and exclusions with redistributions. See [LICENSE](https://github.com/whywhybe/outline-lens/blob/v1.0.1/LICENSE) or LICENSE.txt in the installation package.

## 简体中文

**在长回答里，直接跳到想读的小节。** Outline Lens 为 Codex 桌面端的主聊天和侧边聊天分别提供多级标题目录，同时保留原生问答导航。

### 安装与升级

1. 使用 [Codex Script Loader](https://github.com/JHees/codex-script-loader) 启动 Codex。多窗口需要支持项目聊天窗口的 Loader 版本。
2. 下载 [**outline-lens-1.0.1.zip**](https://github.com/whywhybe/outline-lens/releases/download/v1.0.1/outline-lens-1.0.1.zip)。本地构建后可在 `dist/` 目录中找到。源码压缩包仅供开发。
3. 在 Loader 插件管理页选择从本地 ZIP 安装，确认插件 ID 为 `local.outline-lens`、版本为 `1.0.1`，仅申请 `dom` 权限，随后安装并启用。
4. 打开带有标题的完整回答，点击本栏聊天名称右侧的列表图标。长名称会自动截断，为按钮留出位置。旧版用户可以直接安装同 ID 的新包，必要时单独重载 Outline Lens。停用和移除也在插件管理页完成。

### 使用技巧

- **临时查看**　悬停 200 毫秒预览，移出后收起。点击图标展开，点击空白处或按 Esc 关闭临时面板。
- **跳转与折叠**　点击标题在当前栏定位，点击小箭头折叠下级。支持方向键、Home、End 和回车键。
- **固定与锁定**　图钉让面板保持展开，锁让目录停留在同一条回答。两者可以组合使用，关闭面板时同时重置。
- **双栏阅读**　主聊天和侧聊的目录独立工作。纯色浮层覆盖本栏右上角，最大宽度 264 像素、最大高度 416 像素，超长目录内部滚动。
- **界面语言**　图标不带文字。提示和控件跟随 Codex 中英文设置，其他语言回退到英文。标题保留原文，配色跟随深浅主题。

### 兼容性与隐私

已在 Windows 和支持多窗口的 Loader 修复版（提交 `c5007ed`）上测试。其他系统尚未验证。插件读取已渲染的最终回答标题，利用会话和行标识定位已锁定的回答。插件自身不发起网络请求，不持久保存聊天内容，也无需单独的后台程序。

标题识别依赖 Codex 页面结构。跨虚拟列表跳转依赖非公开的 React 行元数据，客户端升级后可能需要适配。若内容发生变化，请重新选择标题。回答尚未完成或没有标题时，目录可能为空。原生标题栏暂时不可用时，按钮会等待标题栏恢复，避免遮挡正文。若按钮持续缺失，请检查聊天栏和标题栏是否可见，以及当前窗口是否已加载 Loader。

### 许可证

本项目采用 MITNC-1.0（MIT + NO CLAUDE）源代码可用许可证。第 2 条排除 Anthropic 等指定主体，独立用户仍可为自身且非 Anthropic 的目的选择工具。再分发时须保留许可声明和排除条款。完整条款见仓库 LICENSE 或安装包内的 LICENSE.txt。

## Development

Use Node.js 24. Building the plugin and running the package tests require no npm dependencies.

```sh
npm test
npm run build
```

The build writes the unpacked plugin, installable ZIP and SHA-256 file to `dist/`. For a source archive, run `python scripts/source.py` with Python 3.10+.

For integration tests, place the Loader checkout in `../codex-script-loader` and install Playwright and Microsoft Edge. If Playwright is outside the Node module path, set `PLAYWRIGHT_MODULE` to its module directory. Run `npm run browser` for interaction tests and `npm run stress` for performance checks. Both use isolated pages without a Codex account. See `docs/acceptance.md` in the source tree for test scope and limitations.
