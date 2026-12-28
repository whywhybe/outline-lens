function parseOutlineMarkdown(source, options) {
  if (typeof source !== 'string') return [];

  const headings = [];
  const positions = options?.positions === true;
  const setext = options?.setext === true;
  let fence = null;
  let displayMathEnd = null;
  let inComment = false;
  let paragraph = [];
  let paragraphStart = 0;
  const scanLimit = Symbol('inline scan limit');

  function inlineBudget(text) {
    // Repeated searches through unmatched markers must stay linear in the input size.
    let remaining = 1024 + 16 * text.length;
    return (amount = 1) => {
      remaining -= amount;
      if (remaining < 0) throw scanLimit;
    };
  }

  function endOfRun(text, start, spend) {
    const marker = text[start];
    let end = start + 1;
    while (text[end] === marker) {
      spend?.();
      end++;
    }
    return end;
  }

  function findUnescapedEnd(text, start, delimiter, spend) {
    for (let cursor = start; cursor < text.length; cursor++) {
      spend?.();
      if (delimiter[0] === '$' && text[cursor] === '$') {
        const end = endOfRun(text, cursor, spend);
        if (end - cursor === delimiter.length) return cursor;
        cursor = end - 1;
      } else if (text.startsWith(delimiter, cursor)) {
        return cursor;
      } else if (text[cursor] === '\\') {
        cursor++;
      }
    }
    return -1;
  }

  function readCodeSpan(text, start, markerEnd, spend) {
    for (let cursor = markerEnd; cursor < text.length;) {
      const next = text.indexOf('`', cursor);
      spend(next === -1 ? text.length - cursor : next - cursor + 1);
      if (next === -1) break;
      cursor = endOfRun(text, next, spend);
      if (cursor - next !== markerEnd - start) continue;
      const content = text.slice(markerEnd, next);
      const value = /^ .* $/.test(content) && /[^ ]/.test(content)
        ? content.slice(1, -1)
        : content;
      return { value, end: cursor };
    }
    return null;
  }

  function readMathSpan(text, start, markerEnd, spend) {
    const mathOpen = text.slice(start, markerEnd);
    const mathClose = { '\\(': '\\)', '\\[': '\\]' }[mathOpen] || mathOpen;
    const end = findUnescapedEnd(text, markerEnd, mathClose, spend);
    return end > markerEnd ? end + mathClose.length : markerEnd;
  }

  function findLinkEnd(text, start, opening, closing, spend) {
    let depth = 1;
    for (let cursor = start + 1; cursor < text.length; cursor++) {
      spend();
      const char = text[cursor];
      if (char === '\\') {
        cursor++;
      } else if (char === '`' && opening === '[') {
        const markerEnd = endOfRun(text, cursor, spend);
        const code = readCodeSpan(text, cursor, markerEnd, spend);
        cursor = (code?.end ?? markerEnd) - 1;
      } else if (opening === '(' && (char === '<'
        || (depth === 1 && /\s/.test(text[cursor - 1]) && (char === '"' || char === "'")))) {
        const end = findUnescapedEnd(text, cursor + 1, char === '<' ? '>' : char, spend);
        if (end !== -1) cursor = end;
      } else if (char === opening) {
        depth++;
      } else if (char === closing) {
        depth--;
        if (depth === 0) return cursor;
      }
    }
    return -1;
  }

  function readInlineLiteral(text, cursor, spend) {
    const char = text[cursor];
    if (char === '`') {
      const markerEnd = endOfRun(text, cursor, spend);
      return readCodeSpan(text, cursor, markerEnd, spend)
        ?? { value: text.slice(cursor, markerEnd), end: markerEnd };
    }
    if (char === '$') {
      const markerEnd = endOfRun(text, cursor, spend);
      const end = markerEnd - cursor <= 2
        ? readMathSpan(text, cursor, markerEnd, spend)
        : markerEnd;
      return { value: text.slice(cursor, end), end };
    }
    if (char === '\\' && (text[cursor + 1] === '(' || text[cursor + 1] === '[')) {
      const end = readMathSpan(text, cursor, cursor + 2, spend);
      if (end > cursor + 2) return { value: text.slice(cursor, end), end };
    }
    return null;
  }

  function cleanInline(text, spend, depth = 0) {
    if (depth > 64) throw scanLimit;
    spend(text.length);
    const tokens = [];
    const openers = [];
    const whitespace = /\s/u;
    const punctuation = /[\p{P}\p{S}]/u;
    const plainText = /[^`$\\\[!*_]+/y;

    for (let cursor = 0; cursor < text.length;) {
      const char = text[cursor];
      plainText.lastIndex = cursor;
      const plain = plainText.exec(text);
      if (plain) {
        tokens.push(plain[0]);
        cursor = plainText.lastIndex;
        continue;
      }
      const literal = readInlineLiteral(text, cursor, spend);
      if (literal) {
        tokens.push(literal.value);
        cursor = literal.end;
        continue;
      }

      if (char === '\\' && /^[!-/:-@\[-`{-~]$/.test(text[cursor + 1] || '')) {
        tokens.push(text[cursor + 1]);
        cursor += 2;
        continue;
      }

      if (char === '[' || text.startsWith('![', cursor)) {
        const start = char === '[' ? cursor : cursor + 1;
        const labelEnd = findLinkEnd(text, start, '[', ']', spend);
        if (labelEnd !== -1 && text[labelEnd + 1] === '(') {
          const linkEnd = findLinkEnd(text, labelEnd + 1, '(', ')', spend);
          if (linkEnd !== -1) {
            tokens.push(cleanInline(text.slice(start + 1, labelEnd), spend, depth + 1));
            cursor = linkEnd + 1;
            continue;
          }
        }
      }

      if (char === '*' || char === '_') {
        const count = endOfRun(text, cursor, spend) - cursor;
        const before = text[cursor - 1] || ' ';
        const after = text[cursor + count] || ' ';
        const left = !whitespace.test(after)
          && (!punctuation.test(after) || whitespace.test(before) || punctuation.test(before));
        const right = !whitespace.test(before)
          && (!punctuation.test(before) || whitespace.test(after) || punctuation.test(after));
        const canOpen = left && (char === '*' || !right || punctuation.test(before));
        const canClose = right && (char === '*' || !left || punctuation.test(after));
        const token = { char, count };
        while (canClose && token.count > 0) {
          const openerIndex = openers.findLastIndex(opener => {
            spend();
            return opener.char === char;
          });
          if (openerIndex === -1) break;
          const opener = openers[openerIndex];
          const used = Math.min(opener.count, token.count);
          opener.count -= used;
          token.count -= used;
          openers.length = openerIndex + Number(opener.count > 0);
        }
        if (canOpen && token.count > 0) openers.push(token);
        tokens.push(token);
        cursor += count;
        continue;
      }

      tokens.push(char);
      cursor++;
    }

    return tokens.map(token => typeof token === 'string' ? token : token.char.repeat(token.count))
      .join('');
  }

  function addHeading(level, content, from) {
    let text = content;
    try {
      text = cleanInline(content, inlineBudget(content)).trim();
    } catch (error) {
      if (error !== scanLimit) throw error;
    }
    headings.push(positions ? { level, text, from } : { level, text });
  }

  function stripComments(line, spend) {
    const pieces = [];
    let start = 0;
    for (let cursor = 0; cursor < line.length;) {
      if (line.startsWith('<!--', cursor)) {
        pieces.push(line.slice(start, cursor));
        const end = line.indexOf('-->', cursor + 4);
        if (end === -1) {
          inComment = true;
          return pieces.join('');
        }
        cursor = end + 3;
        start = cursor;
      } else {
        const literal = spend && readInlineLiteral(line, cursor, spend);
        cursor = literal?.end ?? (cursor + (line[cursor] === '\\' ? 2 : 1));
      }
    }
    pieces.push(line.slice(start));
    return pieces.join('');
  }

  function sourceLines() {
    return source.matchAll(/([^\r\n]*)(?:\r\n?|\n|$)/g);
  }

  let lines = sourceLines();
  let first = lines.next().value;
  if (/^\uFEFF?---[\t ]*$/.test(first[1])) {
    let closed = false;
    for (const match of lines) {
      if (/^(?:---|\.\.\.)[\t ]*$/.test(match[1])) {
        first = lines.next().value;
        closed = true;
        break;
      }
    }
    if (!closed) {
      lines = sourceLines();
      first = lines.next().value;
    }
  }

  for (let match = first; match; match = lines.next().value) {
    // The BOM affects source offsets, but is not part of the first line's Markdown.
    const from = match.index;
    let line = from === 0 ? match[1].replace(/^\uFEFF/, '') : match[1];
    if (fence) {
      const closing = /^ {0,3}(`+|~+)[\t ]*$/.exec(line);
      if (closing && closing[1][0] === fence[0] && closing[1].length >= fence.length) {
        fence = null;
      }
      continue;
    }
    if (displayMathEnd) {
      if (findUnescapedEnd(line, 0, displayMathEnd) !== -1) displayMathEnd = null;
      continue;
    }

    if (inComment || /^ {0,3}<!--/.test(line)) {
      const start = inComment ? 0 : line.indexOf('<!--') + 4;
      inComment = line.indexOf('-->', start) === -1;
      paragraph = [];
      continue;
    }

    const openingFence = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (openingFence && (openingFence[1][0] === '~' || !line.includes('`', openingFence[0].length))) {
      fence = openingFence[1];
      paragraph = [];
      continue;
    }

    const mathBlock = /^ {0,3}(\$\$(?!\$)|\\\[)/.exec(line);
    if (mathBlock) {
      const delimiter = mathBlock[1] === '$$' ? '$$' : '\\]';
      if (findUnescapedEnd(line, mathBlock[0].length, delimiter) === -1) displayMathEnd = delimiter;
      paragraph = [];
      continue;
    }

    if (/^ {0,3}\t|^ {4}/.test(line)) {
      paragraph = [];
      continue;
    }

    // Recognize block markers from the source, before removing inline comments.
    const heading = /^ {0,3}(#{1,6})(?=[\t ]|$)/.exec(line);
    const underline = setext && /^ {0,3}(=+|-+)[\t ]*$/.exec(line);
    if (line.includes('<!--')) {
      try {
        line = stripComments(line, inlineBudget(line));
      } catch (error) {
        if (error !== scanLimit) throw error;
        line = stripComments(line);
      }
    }

    if (heading) {
      const rest = line.slice(heading[0].length);
      let hashEnd = rest.length;
      while (rest[hashEnd - 1] === ' ' || rest[hashEnd - 1] === '\t') hashEnd--;
      let hashStart = hashEnd;
      while (rest[hashStart - 1] === '#') hashStart--;
      const content = hashStart < hashEnd && /[\t ]/.test(rest[hashStart - 1] ?? '')
        ? rest.slice(0, hashStart)
        : rest;
      addHeading(heading[1].length, content.trim(), from);
      paragraph = [];
    } else if (setext) {
      if (underline && paragraph.length) {
        addHeading(underline[1][0] === '=' ? 1 : 2, paragraph.join(' '), paragraphStart);
        paragraph = [];
      } else if (inComment || !line.trim()
        || /^ {0,3}(?:>|(?:[-+*]|\d{1,9}[.)])(?:[\t ]|$))/.test(line)
        || /^ {0,3}(?:(?:\*[\t ]*){3,}|(?:-[\t ]*){3,}|(?:_[\t ]*){3,})$/.test(line)) {
        paragraph = [];
      } else {
        if (!paragraph.length) paragraphStart = from;
        paragraph.push(line.trim());
      }
    }
  }

  return headings;
}
