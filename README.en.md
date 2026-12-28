# Outline Lens

**Jump to any section of a long answer or Markdown file in Codex Desktop.** Open the outline from the title bar. The main chat and side chat have independent outlines, and the built-in conversation navigator stays available.

[简体中文](README.md) · [Install](#install) · [Release notes](docs/release-notes.md) · [Download](https://github.com/whywhybe/outline-lens/releases/latest)

## Preview

**Two chats side by side** Read the search design on the left and check the indexing details on the right. Each outline tracks your reading position. Pin a panel, fold a branch or jump to a heading without moving the other pane.

![Dark theme with Filter by place selected in the main chat and Index fields in the side chat](docs/images/chat-en.png)

<details>
<summary>View the light theme with Chinese controls</summary>

![Independent main and side chat outlines in the light theme](docs/images/chat-zh.png)

</details>

**Markdown files** Open a file in the side pane to browse headings from the entire document. Jump to an offscreen section without moving your editing selection. Return to an open tab to restore its pinned panel and folded sections.

![Codex Desktop showing a sample photography guide with a subsection highlighted in the outline](docs/images/markdown.png)

The chat images show the plugin running on sample conversation pages. The document screenshot shows a sample guide in Codex Desktop.

## Install

1. Launch Codex Desktop through [Codex Script Loader](https://github.com/JHees/codex-script-loader).
2. Open the Loader plugin manager, choose **Install from GitHub** and paste the repository URL below.
3. Check the name **Outline Lens**, ID `local.outline-lens` and the single permission `dom`. Install and enable the plugin. Open a completed answer with headings and click the list icon in the chat title bar.

```text
https://github.com/whywhybe/outline-lens
```

**Local installation** Download `outline-lens-*.zip` from the [latest release](https://github.com/whywhybe/outline-lens/releases/latest). You can verify it against the matching `.sha256` file. Select the ZIP in the Loader plugin manager. GitHub's Source code archives are for development.

**Updates** Check for updates on the Outline Lens entry in the Loader. Automatic updates are off by default. If the update control is missing, install over the existing copy once using either method above. The Loader preserves the enabled state.

## Using the outline

| Action | How |
| --- | --- |
| Preview the outline | Hover over the list icon for about 200 ms. Move away to dismiss it or click the icon to keep it open. |
| Jump to a section | Select a heading or use ↑, ↓, Home, End and Enter. Click a chevron to fold subheadings. |
| Keep the panel visible | Pin the panel. Long outlines scroll inside it. |
| Refer back to an answer | Lock the outline to that answer as you scroll past others. This control appears only in chats. |
| Close the panel | Press Esc to dismiss a temporary outline. The close button also clears pin and lock. |

Pin and lock work independently. Controls follow the Codex theme and interface language, with English as the fallback for languages other than Chinese. Headings retain their original text.

## Compatibility and privacy

- Tested on Windows. Each window needs an active Loader and a visible native title bar. An unfinished answer or an answer without headings may have an empty outline.
- Markdown support covers top-level ATX and Setext headings. The parser skips fenced code, closed front matter, comments and display math. Complex nested markup may differ from the preview. Web pages, PDFs and plain text have no document outline.
- Outline Lens reads answer headings, identifiers needed to locate answers and the current Markdown document in memory. It makes no network requests, writes no files and stores no chat content. The Loader handles GitHub requests for installation and updates.
- Navigation relies on Codex page structure and internal editor interfaces. Changes to the client may affect navigation. If the editor cannot be identified, the file outline button stays hidden.

[Development](docs/development.md) · [Test report](docs/acceptance.md) · [License (MIT + NO CLAUDE)](LICENSE)

Thanks to [JHees](https://github.com/JHees) for [Codex Script Loader](https://github.com/JHees/codex-script-loader) and the Markdown integration example in [Better UI](https://github.com/JHees/better-ui-improvements-for-codex). Outline Lens is independently maintained and works without Better UI.
