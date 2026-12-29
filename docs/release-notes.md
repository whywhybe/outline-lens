# Outline Lens v1.1.2

## 更新说明

- 修复 ChatGPT 模式下打开右侧「摘要」后主聊天目录消失的问题。左侧导航栏展开或收起时，目录都保留在标题栏的分享按钮左侧。
- 在插件清单中明确标注作者，并将中英文 README 标题链接到项目仓库。Windows 版 Script Loader 0.6.7 的插件列表现在显示 `whywhybe` 和 `github.com/whywhybe/outline-lens`。GitHub 更新源保持不变。

### 安装与升级

在 [Codex Script Loader](https://github.com/JHees/codex-script-loader) 中检查插件更新，或从 [Outline Lens 仓库](https://github.com/whywhybe/outline-lens) 安装。从 v1.0.1 或更早版本升级时，请先覆盖安装一次。

[安装包 outline-lens-1.1.2.zip](https://github.com/whywhybe/outline-lens/releases/download/v1.1.2/outline-lens-1.1.2.zip) · [SHA-256 校验文件](https://github.com/whywhybe/outline-lens/releases/download/v1.1.2/outline-lens-1.1.2.zip.sha256)

## Release notes

- Keep the main chat outline to the left of Share when Summary opens in a ChatGPT window, with the navigation sidebar either open or closed.
- Set the author explicitly and link both README titles to the project. Script Loader 0.6.7 on Windows now shows `whywhybe` and `github.com/whywhybe/outline-lens` in the plugin list. The GitHub update source is unchanged.

Use **Check for plugin updates** in [Codex Script Loader](https://github.com/JHees/codex-script-loader) or install from the [Outline Lens repository](https://github.com/whywhybe/outline-lens). For v1.0.1 or earlier, install over the existing copy once.

[验收记录 / Test report](https://github.com/whywhybe/outline-lens/blob/v1.1.2/docs/acceptance.md) · [License](https://github.com/whywhybe/outline-lens/blob/v1.1.2/LICENSE)

---

# Outline Lens v1.1.1

## 更新说明

- 修复打开 Codex「摘要」后主聊天目录图标消失的问题。即使主聊天和摘要共用一组按钮，目录也会留在聊天标题栏的分享按钮左侧。
- 可以在固定或锁定目录时开关摘要、拖动分隔线。摘要区域不会出现额外的目录。保留侧边聊天和 Markdown 文档的独立目录。
- 插件 ID 仍为 `local.outline-lens`，仅需 `dom` 权限。无需改动 Script Loader 或 Better UI。

### 安装与升级

在 [Codex Script Loader](https://github.com/JHees/codex-script-loader) 中为 Outline Lens 检查更新，或选择「从 GitHub 安装」并粘贴 `https://github.com/whywhybe/outline-lens`。从 v1.0.1 或更早版本升级时，请覆盖安装一次。

[安装包 outline-lens-1.1.1.zip](https://github.com/whywhybe/outline-lens/releases/download/v1.1.1/outline-lens-1.1.1.zip) · [SHA-256 校验文件](https://github.com/whywhybe/outline-lens/releases/download/v1.1.1/outline-lens-1.1.1.zip.sha256)

## Release notes

- Fixed the missing main chat outline button when the Summary panel is open. The button stays to the left of Share in the chat title bar, even when Codex groups the controls for both panes together.
- Pinned and locked outlines stay in place while you toggle or resize Summary. Side chats and Markdown files keep their own outlines.
- The plugin ID remains `local.outline-lens` and the only permission is `dom`. No changes to Script Loader or Better UI are required.

Check for updates in Script Loader, install from GitHub using `https://github.com/whywhybe/outline-lens`, or install the ZIP above. For v1.0.1 and earlier, install over the existing copy once.

[验收记录 / Test report](https://github.com/whywhybe/outline-lens/blob/v1.1.1/docs/acceptance.md) · [License](https://github.com/whywhybe/outline-lens/blob/v1.1.1/LICENSE)

# Outline Lens v1.1.0

## 更新说明

**侧栏 Markdown 目录**　打开 Markdown 文件，点击标题栏的列表图标，就能浏览整篇文档的标题。点击屏幕外的章节可直接跳转，编辑选区保持原位。滚动时目录会高亮当前小节。

- 每个打开的 Markdown 标签页分别记住固定和折叠状态。切换到侧边聊天时恢复回答目录，网页、PDF 和纯文本不显示文档目录。
- 支持顶层井号标题和下划线标题。复杂嵌套语法可能与原生预览有差异。
- 接入 [Codex Script Loader](https://github.com/JHees/codex-script-loader) 的 GitHub 更新功能。插件 ID 仍为 `local.outline-lens`，权限仍只有 `dom`。自动更新默认关闭。

### 安装与升级

在 Loader 里选择 **从 GitHub 安装**，粘贴 `https://github.com/whywhybe/outline-lens`。也可以下载 [outline-lens-1.1.0.zip](https://github.com/whywhybe/outline-lens/releases/download/v1.1.0/outline-lens-1.1.0.zip)，用 [SHA-256](https://github.com/whywhybe/outline-lens/releases/download/v1.1.0/outline-lens-1.1.0.zip.sha256) 校验后从本地安装。

**从 v1.0.1 或更早版本升级**　旧安装包未声明更新源。请用上述方式覆盖安装一次，之后可在 Loader 中检查更新。

## Release notes

**Markdown outlines in the side pane** Browse the entire document from the title bar, jump to offscreen headings without moving your selection and follow the highlighted section as you scroll.

- Each open Markdown tab remembers its pinned panel and folded sections. Side chats keep their own answer outlines. Web pages, PDFs and plain text have no document outline.
- The parser recognizes top-level ATX and Setext headings. Complex nested markup may differ from the preview.
- Script Loader can now check GitHub Releases for updates. The plugin ID remains `local.outline-lens` and the only permission is `dom`. Automatic updates are off by default.

### Install or upgrade

Choose **Install from GitHub** in Script Loader and paste `https://github.com/whywhybe/outline-lens`. Alternatively, install the ZIP linked above. If you use v1.0.1 or earlier, install over it once to enable future update checks.

[使用说明与效果图](https://github.com/whywhybe/outline-lens/blob/v1.1.0/README.md) · [English guide](https://github.com/whywhybe/outline-lens/blob/v1.1.0/README.en.md) · [验收记录 / Test report](https://github.com/whywhybe/outline-lens/blob/v1.1.0/docs/acceptance.md) · [License](https://github.com/whywhybe/outline-lens/blob/v1.1.0/LICENSE)

# Outline Lens v1.0.1

## What's changed

- Each chat now has an outline button in its own title bar. Long titles shorten automatically, keeping the button above the conversation.
- Pinned outlines stay open when resizing a split view. If Codex temporarily removes a toolbar, its button waits for the toolbar to return.
- Panels open immediately. Removing the entrance animation reduced CPU use when opening two long outlines together.

**Upgrade** · Download [outline-lens-1.0.1.zip](https://github.com/whywhybe/outline-lens/releases/download/v1.0.1/outline-lens-1.0.1.zip) and install it over the previous version in Script Loader. Reload Outline Lens if needed. The plugin ID and permission (`dom`) are unchanged.

## 本次更新

- 主聊天和侧聊的目录按钮分别嵌入各自的标题栏。聊天名称过长时自动省略，按钮不会再落到正文上方。
- 调整双栏宽度时，已固定的目录保持展开。若 Codex 暂时移除标题栏，按钮会等标题栏恢复后再显示。
- 取消展开动画，降低同时打开两个长目录时的 CPU 开销。

**升级方式** · 下载 [outline-lens-1.0.1.zip](https://github.com/whywhybe/outline-lens/releases/download/v1.0.1/outline-lens-1.0.1.zip)，在 Script Loader 中覆盖安装，必要时单独重载 Outline Lens。插件 ID 和权限（`dom`）保持不变。源码压缩包仅供开发使用。

[Verification / 验收记录](https://github.com/whywhybe/outline-lens/blob/v1.0.1/docs/acceptance.md) · [MITNC-1.0](https://github.com/whywhybe/outline-lens/blob/v1.0.1/LICENSE)

# Outline Lens v1.0.0

First stable release for Codex Script Loader. Jump between headings in a long answer while keeping the main chat and side chat independent.

- A compact icon per pane, with hover preview, keyboard navigation and collapsible headings.
- Pin the panel or lock it to a particular answer. Each pane remembers its own state until you close the panel.
- Light and dark themes, English and Chinese controls, and original heading text.

**Install** `outline-lens-1.0.0.zip` through the Loader plugin manager. Verify the adjacent SHA-256 file if desired. Updating from 0.1.2 keeps the plugin ID and permissions. The runtime code is unchanged from 0.1.2.

Tested on Windows with Loader commit `c5007ed`. Project chat windows require a compatible Loader. Future changes to Codex page structure may affect navigation.

## 首个正式版

主聊天和侧聊可以独立展开目录、折叠层级、跳转标题、固定面板或锁定回答。纯图标入口支持深浅主题，控件自动切换中英文。

请从发布附件下载 `outline-lens-1.0.0.zip`，通过 Loader 插件管理页安装。源码压缩包供开发使用。从 0.1.2 升级保留插件 ID 和权限，本次正式版沿用同一份运行代码。已在 Windows 上测试，多窗口需要兼容的 Loader 版本。

License / 许可证 · [MITNC-1.0](https://github.com/whywhybe/outline-lens/blob/v1.0.0/LICENSE) (MIT + NO CLAUDE)
