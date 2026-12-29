<div align="center">

# [Outline Lens for Codex](https://github.com/whywhybe/outline-lens)

**为主聊天、侧边聊天和 Markdown 文档提供独立的多级目录。**

[![权限：dom](https://img.shields.io/badge/permission-dom-14b8a6)](#兼容性与隐私)
[![许可证：MITNC](https://img.shields.io/badge/license-MITNC-blue)](LICENSE)
[![运行环境：Codex Script Loader](https://img.shields.io/badge/runtime-Codex%20Script%20Loader-111827)](https://github.com/JHees/codex-script-loader)
[![运行模式：仅渲染进程](https://img.shields.io/badge/mode-renderer--only-7c3aed)](#兼容性与隐私)

**简体中文** · [English](README.en.md)

</div>

![浅色主题下，主聊天定位到按地点筛选，侧边聊天定位到索引字段](docs/images/chat-zh.png)

[下载](https://github.com/whywhybe/outline-lens/releases/latest) · [安装](#安装) · [更新说明](docs/release-notes.md)

**双栏聊天**　从 Codex 桌面端的聊天标题栏打开目录，点击标题就能跳到对应小节。左右两栏可以分别固定目录、折叠层级，高亮跟随各自的阅读位置。Codex 原生问答导航照常使用。

<details>
<summary>查看深色主题和英文界面</summary>

![深色主题中的主聊天与侧边聊天目录](docs/images/chat-en.png)

</details>

**Markdown 文档**　在侧栏打开文件，目录会列出整篇文档的标题。点击屏幕外的章节也能跳转，编辑选区保持原位。切换文件再回来，原标签页的固定和折叠状态会恢复。

![Codex 中的城市摄影手册，文档目录高亮光线与构图下的寻找侧光](docs/images/markdown.png)

双栏图来自运行插件的示例对话页面。文档图截自 Codex 桌面端，使用示例手册。

## 安装

1. 通过 [Codex Script Loader](https://github.com/JHees/codex-script-loader) 启动 Codex 桌面端。
2. 在 Loader 插件管理页选择 **从 GitHub 安装**，粘贴下面的仓库地址。
3. 确认插件名为 **Outline Lens**，ID 为 `local.outline-lens`，仅请求 `dom` 权限。安装并启用后，打开一条带标题的完整回答，点击聊天名称右侧的列表图标。

```text
https://github.com/whywhybe/outline-lens
```

**从本地安装**　从[最新发布页](https://github.com/whywhybe/outline-lens/releases/latest)下载 `outline-lens-*.zip`，可用同名 `.sha256` 文件校验。在 Loader 里选择 **安装插件 ZIP**。GitHub 自动生成的 Source code 压缩包仅供开发。

**检查更新**　在 Loader 中找到 Outline Lens，选择检查更新。自动更新默认关闭。若已安装的插件没有更新入口，可用上述任一方式覆盖安装一次，保留原有启用状态。

## 使用技巧

| 想做什么 | 怎么操作 |
| --- | --- |
| 快速查看目录 | 在标题栏列表图标上悬停约 200 毫秒。移开鼠标收起，点击图标可保持展开。 |
| 跳到某一节 | 点击标题，或用 ↑、↓、Home、End 选择后按 Enter。点击小箭头可折叠子标题。 |
| 边读边查看目录 | 点击图钉固定面板。长目录在面板内部滚动。 |
| 对照前面的回答 | 点击锁形图标锁定当前回答，滚到其他回答时目录仍指向原文。此功能仅用于聊天。 |
| 关闭目录 | 按 Esc 收起临时面板。点击关闭按钮会同时取消固定和锁定。 |

固定与锁定可以单独使用，也可以同时开启。控件跟随 Codex 的深浅主题和中英文设置，其他语言回退到英文。标题保留原文。

## 兼容性与隐私

- 已在 Windows 上验证。多窗口需要 Loader 在各窗口分别加载脚本。若某个独立窗口没有按钮，请先检查该窗口的 Loader 和原生标题栏。回答尚未完成或没有标题时，目录可能为空。
- Markdown 目录识别顶层井号标题和下划线标题，跳过围栏代码块、已闭合的文档头、注释和块级公式。复杂嵌套语法可能与预览有差异。网页、PDF 和纯文本标签页不显示文档目录。
- 插件在内存中读取回答标题、定位回答所需的标识和当前 Markdown 文档。它不写入文件、不保存聊天内容，也不主动联网。安装与更新时的 GitHub 请求由 Loader 负责。
- 插件依赖 Codex 的页面结构和内部编辑器接口。客户端更新后，部分跳转功能可能需要适配。无法识别编辑器时，文档入口会隐藏。

[开发指南](docs/development.md) · [验收记录](docs/acceptance.md) · [许可证（MIT + NO CLAUDE）](LICENSE)

感谢 [JHees](https://github.com/JHees) 开发 [Codex Script Loader](https://github.com/JHees/codex-script-loader)，并通过 [Better UI](https://github.com/JHees/better-ui-improvements-for-codex) 提供 Markdown 集成参考。Outline Lens 独立维护，无需安装 Better UI。
