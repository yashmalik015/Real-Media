// Minimal, safe Markdown renderer for AI answers.
// Builds React elements only (no dangerouslySetInnerHTML), so any HTML in the text
// is shown as plain text. Supports: fenced code blocks, headings, bullet and
// numbered lists, blockquotes, paragraphs, inline code, bold, italic and links
// (http, https and mailto only). Unclosed code fences render as code, which keeps
// partially streamed answers readable.

const SAFE_URL = /^(https?:\/\/|mailto:)/i;

// Inline tokens, in priority order: code, link, bold, italic, bare URL.
// Underscore emphasis only counts at word boundaries, so snake_case and
// window.__name stay literal (as in CommonMark).
const INLINE_PATTERN =
  /(`[^`\n]+`)|(\[[^\]\n]+\]\([^)\s]+\))|(\*\*[^*\n]+\*\*|(?<!\w)__[^_\n]+__(?!\w))|(\*[^*\n]+\*|(?<!\w)_[^_\n]+_(?!\w))|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;

function renderInline(text, keyPrefix) {
  const nodes = [];
  let last = 0;
  let i = 0;
  for (const match of text.matchAll(INLINE_PATTERN)) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const [token, code, link, bold, italic, url] = match;
    const key = `${keyPrefix}-${i++}`;
    if (code) {
      nodes.push(<code key={key} className="aw-md-code">{code.slice(1, -1)}</code>);
    } else if (link) {
      const [, label, href] = link.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      nodes.push(
        SAFE_URL.test(href)
          ? <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow">{label}</a>
          : <span key={key}>{label}</span>,
      );
    } else if (bold) {
      nodes.push(<strong key={key}>{renderInline(bold.slice(2, -2), key)}</strong>);
    } else if (italic) {
      nodes.push(<em key={key}>{renderInline(italic.slice(1, -1), key)}</em>);
    } else if (url) {
      nodes.push(<a key={key} href={url} target="_blank" rel="noopener noreferrer nofollow">{url}</a>);
    } else {
      nodes.push(token);
    }
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function parseBlocks(source) {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    const fence = line.match(/^\s*```\s*([\w+-]*)\s*$/);
    if (fence) {
      const body = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) body.push(lines[i++]);
      i++; // skip closing fence (or run past the end while streaming)
      blocks.push({ type: 'code', lang: fence[1], text: body.join('\n') });
      continue;
    }

    if (!line.trim()) { i++; continue; }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      blocks.push({ type: 'heading', level: Math.min(heading[1].length, 4), text: heading[2] });
      i++;
      continue;
    }

    const listMatch = line.match(/^\s*([-*+]|\d+[.)])\s+(.*)$/);
    if (listMatch) {
      const ordered = /\d/.test(listMatch[1]);
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*([-*+]|\d+[.)])\s+(.*)$/);
        if (m && /\d/.test(m[1]) === ordered) { items.push(m[2]); i++; continue; }
        // Indented continuation line belongs to the previous item
        if (items.length && /^\s{2,}\S/.test(lines[i])) { items[items.length - 1] += ` ${lines[i].trim()}`; i++; continue; }
        break;
      }
      blocks.push({ type: ordered ? 'ol' : 'ul', items });
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ''));
      blocks.push({ type: 'quote', text: quote.join(' ') });
      continue;
    }

    const para = [];
    while (
      i < lines.length && lines[i].trim() &&
      !/^\s*```/.test(lines[i]) && !/^#{1,6}\s/.test(lines[i]) &&
      !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i]) && !/^\s*>/.test(lines[i])
    ) para.push(lines[i++]);
    blocks.push({ type: 'p', lines: para });
  }
  return blocks;
}

export function SafeMarkdown({ text }) {
  const blocks = parseBlocks(text || '');
  return (
    <div className="aw-md">
      {blocks.map((block, idx) => {
        const key = `b${idx}`;
        switch (block.type) {
          case 'code':
            return (
              <pre key={key} className="aw-md-pre" data-lang={block.lang || undefined}>
                <code>{block.text}</code>
              </pre>
            );
          case 'heading': {
            const Tag = `h${block.level + 2}`; // h3–h6 inside a chat bubble
            return <Tag key={key} className="aw-md-heading">{renderInline(block.text, key)}</Tag>;
          }
          case 'ul':
          case 'ol': {
            const List = block.type;
            return (
              <List key={key}>
                {block.items.map((item, j) => <li key={`${key}-${j}`}>{renderInline(item, `${key}-${j}`)}</li>)}
              </List>
            );
          }
          case 'quote':
            return <blockquote key={key}>{renderInline(block.text, key)}</blockquote>;
          default:
            return (
              <p key={key}>
                {block.lines.map((l, j) => (
                  <span key={`${key}-${j}`}>
                    {j > 0 && <br />}
                    {renderInline(l, `${key}-${j}`)}
                  </span>
                ))}
              </p>
            );
        }
      })}
    </div>
  );
}
