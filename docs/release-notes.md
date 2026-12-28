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

## Outline Lens v1.0.0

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
