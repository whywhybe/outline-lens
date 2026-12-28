const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../src/markdown.js'), 'utf8');
const context = vm.createContext({});
const parseOutlineMarkdown = vm.runInContext(`(() => {
  'use strict';
  ${source}
  return parseOutlineMarkdown;
})()`, context);

function checkOutline(markdown, expected, options) {
  // Literal objects created in the VM have different realm prototypes.
  const actual = parseOutlineMarkdown(markdown, options);
  assert.deepEqual(structuredClone(actual), expected);
}

test('evaluates inside a closed scope and exposes no globals', () => {
  assert.equal(typeof parseOutlineMarkdown, 'function');
  assert.equal(vm.runInContext('typeof parseOutlineMarkdown', context), 'undefined');
  assert.deepEqual(Object.keys(context), []);
});

test('returns Chinese ATX headings from levels one to six in source order', () => {
  checkOutline('\uFEFF# 一级\r\n  ## 二级\r### 三级\n#### 四级\n##### 五级\n   ###### 六级', [
    { level: 1, text: '一级' },
    { level: 2, text: '二级' },
    { level: 3, text: '三级' },
    { level: 4, text: '四级' },
    { level: 5, text: '五级' },
    { level: 6, text: '六级' },
  ]);
});

test('preserves duplicate headings and strips only separate closing hash runs', () => {
  checkOutline('# 同名 ### \t\n##\t同名\n# 同名\n# C#\n# 尾部#\n# 转义 \\#\n# 内部 ## 标记\n# ###', [
    { level: 1, text: '同名' },
    { level: 2, text: '同名' },
    { level: 1, text: '同名' },
    { level: 1, text: 'C#' },
    { level: 1, text: '尾部#' },
    { level: 1, text: '转义 #' },
    { level: 1, text: '内部 ## 标记' },
    { level: 1, text: '' },
  ]);
});

test('keeps code content and link labels while removing paired inline formatting', () => {
  checkOutline([
    '# **粗体 *斜体*** 和 __强调__ 与 _说明_',
    '## [**中文链接** 和 `a]b`](https://example.test/路径(a))',
    '### **`` a`_* ``** + `x_y` + snake_case + \\*字面\\* + 未闭合*',
    '#### [普通方括号] 与 ![替代文字](<图(一).png>) 和 [带标题的链接](目标 "右括号 )")',
  ].join('\n'), [
    { level: 1, text: '粗体 斜体 和 强调 与 说明' },
    { level: 2, text: '中文链接 和 a]b' },
    { level: 3, text: 'a`_* + x_y + snake_case + *字面* + 未闭合*' },
    { level: 4, text: '[普通方括号] 与 替代文字 和 带标题的链接' },
  ]);
});

test('preserves inline math delimiters, escaped dollars, stars and subscripts', () => {
  checkOutline(String.raw`# **比较** $x_i * y_j = z$ 与 \(u_a = v_b\) ###
## $$a_{i}$$ 与 \[b = c\] 和 $p\$q$`, [
    { level: 1, text: String.raw`比较 $x_i * y_j = z$ 与 \(u_a = v_b\)` },
    { level: 2, text: String.raw`$$a_{i}$$ 与 \[b = c\] 和 $p\$q$` },
  ]);
});

test('ignores display math, equals signs and would-be Setext headings', () => {
  checkOutline(String.raw`第一段
========
第二段
---
# 显示公式前
$$
x = y
===
# 公式内文字
\$$
## 仍在公式中
$$
\[
a &= b
========
## 公式内文字
\]
$$ e = f $$
\[ g = h \]
### 显示公式后`, [
    { level: 1, text: '显示公式前' },
    { level: 3, text: '显示公式后' },
  ]);
});

test('ignores fenced and indented code with Markdown-like contents', () => {
  checkOutline([
    '   ````md', '# 反引号围栏', '```', '## 短围栏后', '~~~~', '## 其他围栏后',
    '```` extra', '# 非闭合围栏后', '$$', '  `````  ', '# 反引号围栏外',
    '~~~md', '# 波浪号围栏', '~~~\t', '    # 四空格代码', '\t# 制表符代码',
    '  \t## 混合缩进代码', '#无间隔', '####### 七级', '   ### 三空格标题',
  ].join('\n'), [
    { level: 1, text: '反引号围栏外' },
    { level: 3, text: '三空格标题' },
  ]);
});

test('handles unfinished preview text without leaking state between calls', () => {
  checkOutline('# 可见\n```\n# 围栏尚未关闭', [{ level: 1, text: '可见' }]);
  checkOutline('# 可见\n$$\nx = y\n# 公式尚未关闭', [{ level: 1, text: '可见' }]);
  checkOutline('# 后一次预读', [{ level: 1, text: '后一次预读' }]);
  checkOutline('', []);
  checkOutline(null, []);
});

test('reports original UTF-16 line starts across BOM, CRLF, CR, LF and astral text', () => {
  const markdown = '\uFEFF# 同名😀\r\n  ## 同名😀\r非标题👋\n\n# 同名😀';
  checkOutline(markdown, [
    { level: 1, text: '同名😀', from: 0 },
    { level: 2, text: '同名😀', from: 9 },
    { level: 1, text: '同名😀', from: 26 },
  ], { positions: true, setext: true });
  checkOutline('\uFEFF标题\n===', [{ level: 1, text: '标题', from: 0 }], {
    positions: true, setext: true,
  });
});

test('skips closed front matter at the start and keeps headings after an unclosed opener', () => {
  const options = { positions: true, setext: true };
  for (const closing of ['---', '...']) {
    const metadata = ['\uFEFF---', '# YAML 注释', 'title: "🗂 metadata"', '--- still metadata', closing, '']
      .join('\r\n');
    checkOutline(metadata + '# 正文', [
      { level: 1, text: '正文', from: metadata.length },
    ], options);
  }
  checkOutline('---\n# 可见', [{ level: 1, text: '可见', from: 4 }], options);
  checkOutline('\n---\n# 可见\n---', [{ level: 1, text: '可见', from: 5 }], options);
});

test('excludes fenced code, block math and comments from both heading forms', () => {
  const markdown = [
    '```md', '# 围栏内', '围栏内 Setext', '===', '```',
    '~~~', '    ### 代码标题', '~~~',
    '    缩进代码', '===',
    '$$', '# 美元公式内', '公式内 Setext', '---', '\\$$', '$$',
    '\\[', '## 方括号公式内', '===', '\\]',
    '<!--', '# 注释内', '注释内 Setext', '===', '-->',
    '# 可见 <!-- 隐藏 --> 标题',
    '# `<!--` 和 $<!--$ 保持字面量',
    '正文 <!-- 跨行', '## 注释内', '-->',
    '# 最后',
    '<!-- 未闭合', '## 后续预览',
  ].join('\r\n');
  const options = { positions: true, setext: true };
  checkOutline(markdown, [
    { level: 1, text: '可见  标题', from: markdown.indexOf('# 可见') },
    { level: 1, text: '<!-- 和 $<!--$ 保持字面量', from: markdown.indexOf('# `<!--`') },
    { level: 1, text: '最后', from: markdown.indexOf('# 最后') },
  ], options);
  checkOutline('# 后续解析', [{ level: 1, text: '后续解析', from: 0 }], options);
});

test('accepts optional Setext headings without promoting list items or thematic breaks', () => {
  const markdown = [
    '# 同名', '', '   **同名**', '===  ', '', '第一行', '第二行 `a_b`', '---\t', '',
    '- 列表项', '---', '> 引用', '===', '', '普通段落', '* * *', '', '结尾',
  ].join('\n');
  const atx = { level: 1, text: '同名' };
  checkOutline(markdown, [atx]);
  checkOutline(markdown, [{ ...atx, from: 0 }], { positions: true });
  checkOutline(markdown, [atx, atx, { level: 2, text: '第一行 第二行 a_b' }], { setext: true });
  checkOutline(markdown, [
    { ...atx, from: 0 },
    { ...atx, from: markdown.indexOf('   **同名**') },
    { level: 2, text: '第一行 第二行 a_b', from: markdown.indexOf('第一行') },
  ], { positions: true, setext: true });
});

function timedOutline(markdown, limitMs, t) {
  const options = { positions: true, setext: true };
  const start = performance.now();
  const actual = vm.runInNewContext('parseOutlineMarkdown(markdown, options)', {
    parseOutlineMarkdown, markdown, options,
  }, { timeout: limitMs });
  const elapsed = performance.now() - start;
  t.diagnostic('Parsed in ' + elapsed.toFixed(1) + ' ms (limit ' + limitMs + ' ms)');
  assert.ok(elapsed < limitMs);
  return structuredClone(actual);
}

test('parses 1 MiB of text with 1000 headings within 2 seconds', t => {
  const byteCount = 1024 * 1024;
  const chunks = [];
  const expected = [];
  let from = 0;
  for (let index = 0; index < 1000; index++) {
    const text = 'Heading ' + index;
    const atx = index % 2 === 0;
    const heading = atx ? '## **' + text + '**\r\n' : text + '\r\n===\r\n';
    const body = '\r\n' + 'a'.repeat(1000) + '\r\n\r\n';
    chunks.push(heading, body);
    expected.push({ level: atx ? 2 : 1, text, from });
    from += heading.length + body.length;
  }
  chunks.push('b'.repeat(byteCount - from));
  const markdown = chunks.join('');
  assert.equal(Buffer.byteLength(markdown), byteCount);
  assert.deepEqual(timedOutline(markdown, 2000, t), expected);
});

test('bounds work on malformed markers, deeply nested links and long ATX tails', t => {
  const malformed = '['.repeat(200000) + '\\['.repeat(100000);
  const nested = '['.repeat(12000) + 'label' + '](url)'.repeat(12000);
  const longTail = ' '.repeat(300000) + '#suffix';
  const fence = '`'.repeat(150000);
  const markdown = [
    '# ' + malformed, '# ' + nested, '# before' + longTail,
    fence + 'lang\u2028info', '# in fence', fence, '## After',
  ].join('\n');
  const headings = timedOutline(markdown, 3000, t);
  assert.equal(headings.length, 4);
  assert.equal(headings[0].text, malformed);
  assert.equal(headings[1].text, nested);
  assert.equal(headings[2].text, 'before' + longTail);
  assert.deepEqual(headings[3], { level: 2, text: 'After', from: markdown.indexOf('## After') });
});
