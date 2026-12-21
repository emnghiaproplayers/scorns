// The little bit of Markdown product descriptions use: bullets, bold and italics.
// Everything here is pure text work, so it is tested without a browser.

export type Edit = { text: string; start: number; end: number };

/** What search engines and share cards should see: the words, without the markup. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+[.)]\s+/gm, '')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(\*|_)(.+?)\1/g, '$2')
    .replace(/\s*\n\s*/g, ' ')
    .trim();
}

/** Puts a marker (`**` or `*`) around the selection, or twice at the caret when nothing is selected. */
export function wrapSelection(text: string, start: number, end: number, marker: string): Edit {
  const selected = text.slice(start, end);
  const next = `${text.slice(0, start)}${marker}${selected}${marker}${text.slice(end)}`;
  // With nothing selected the caret lands between the two markers, ready to type.
  return { text: next, start: start + marker.length, end: end + marker.length };
}

/** Turns every line the selection touches into a bullet, or back into plain lines if all are bullets. */
export function toggleBullets(text: string, start: number, end: number): Edit {
  const from = text.lastIndexOf('\n', start - 1) + 1;
  const endOfLast = text.indexOf('\n', end);
  const to = endOfLast === -1 ? text.length : endOfLast;
  const lines = text.slice(from, to).split('\n');
  const allBullets = lines.every((line) => /^\s*[-*]\s/.test(line));
  const changed = lines
    .map((line) => (allBullets ? line.replace(/^(\s*)[-*]\s/, '$1') : `- ${line}`))
    .join('\n');
  return {
    text: text.slice(0, from) + changed + text.slice(to),
    start: from,
    end: from + changed.length,
  };
}

/** Makes the selected words CAPITAL LETTERS. Markdown has no such thing, so the letters themselves change. */
export function upperSelection(text: string, start: number, end: number): Edit {
  const upper = text.slice(start, end).toLocaleUpperCase('vi');
  return { text: text.slice(0, start) + upper + text.slice(end), start, end };
}
