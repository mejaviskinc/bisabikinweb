export function splitEditorialLinks(input) {
  const source = String(input ?? '');
  const pattern = /\\[([^\\]]+)\\]\\((https:\\/\\/[^)\\s]+)\\)|(https:\\/\\/[^\\s<>]+)/g;
  const parts = [];
  let cursor = 0;
  let match;

  while ((match = pattern.exec(source))) {
    const markdownLabel = match[1];
    const rawUrl = match[2] || match[3];
    const safeCandidate = markdownLabel
      ? rawUrl
      : rawUrl.replace(/[.,;!?]+$/, '');
    let parsed;

    try {
      parsed = new URL(safeCandidate);
    } catch {
      continue;
    }

    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) continue;

    if (match.index > cursor) {
      parts.push({ type: 'text', value: source.slice(cursor, match.index) });
    }

    parts.push({
      type: 'link',
      label: markdownLabel || safeCandidate,
      href: parsed.href,
      external: parsed.origin !== 'https://bisabikinweb.site'
    });

    const suffix = rawUrl.slice(safeCandidate.length);
    if (suffix) parts.push({ type: 'text', value: suffix });
    cursor = match.index + match[0].length;
  }

  if (cursor < source.length) parts.push({ type: 'text', value: source.slice(cursor) });
  return parts.length ? parts : [{ type: 'text', value: source }];
}
