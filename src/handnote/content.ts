import type { Handnote, HandnoteBlock, Sheet } from './types.ts';

/** Lines on a contents page. More pages than this continue on another one. */
const CONTENTS_LINES = 14;
const [LONGEST_NAME, LONGEST_PAGE_TITLE, MOST_PAGES] = [40, 28, 60];

export interface InlinePart {
  text: string;
  mark?: 'highlight' | 'red';
}

/** Splits `==yellow==` and `**red**` from the rest. A mark that is never closed stays as it is written. */
export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let end = 0;
  for (const match of text.matchAll(/==(.+?)==|\*\*(.+?)\*\*/g)) {
    if (match.index > end) parts.push({ text: text.slice(end, match.index) });
    parts.push(match[1] !== undefined ? { text: match[1], mark: 'highlight' } : { text: match[2], mark: 'red' });
    end = match.index + match[0].length;
  }
  if (end < text.length) parts.push({ text: text.slice(end) });
  return parts;
}

export const withoutMarks = (text: string): string =>
  parseInline(text)
    .map((part) => part.text)
    .join('');

/** Splits `x^{2}` and `w_{ij}` into normal, raised and lowered text. */
export function parseFormula(formula: string): { text: string; place?: 'up' | 'down' }[] {
  return formula
    .split(/([\^_]\{[^}]*\})/)
    .filter(Boolean)
    .map((part) => {
      const match = /^([\^_])\{([^}]*)\}$/.exec(part);
      return match ? { text: match[2], place: match[1] === '^' ? ('up' as const) : ('down' as const) } : { text: part };
    });
}

const countContentsPages = (note: Handnote) => Math.max(1, Math.ceil(note.pages.length / CONTENTS_LINES));

/** The whole book in order: cover, contents, pages, a blank page where the count is odd, and the back cover. */
export function buildSheets(note: Handnote): Sheet[] {
  const contentsPages = countContentsPages(note);
  const entries = note.pages.map(({ title }, i) => ({ title, page: 1 + contentsPages + i }));
  const sheets: Sheet[] = [{ kind: 'front', note }];
  for (let i = 0; i < contentsPages; i++) {
    sheets.push({
      kind: 'contents',
      entries: entries.slice(i * CONTENTS_LINES, (i + 1) * CONTENTS_LINES),
      isContinued: i > 0,
    });
  }
  sheets.push(...note.pages.map((page): Sheet => ({ kind: 'page', page })));
  if (sheets.length % 2 === 0) sheets.push({ kind: 'blank' });
  sheets.push({ kind: 'back', note });
  return sheets;
}

const isSafeLink = (href: string) => /^(https?:\/\/|mailto:)\S+$/i.test(href) || /^\/(?!\/)\S*$/.test(href);
const isSafeSource = (src: string) => /^https:\/\/\S+$/i.test(src) || /^[\w-][\w\-./]*$/.test(src);

/** What must never be inside a hand-written drawing. */
export const isSafeSvg = (svg: string): boolean =>
  /^\s*<svg[\s>]/i.test(svg) &&
  !/<\s*(script|foreignObject|style|iframe|image)\b/i.test(svg) &&
  !/\son\w+\s*=/i.test(svg) &&
  !/href\s*=\s*["']?(?!["']?#)/i.test(svg) &&
  !/url\(\s*["']?(?!["']?#)/i.test(svg);

function checkBlock(block: HandnoteBlock, add: (problem: string) => void): void {
  const need = (value: string, name: string) => {
    if (!value.trim()) add(`'${name}' of a ${block.type} is empty`);
  };
  switch (block.type) {
    case 'text':
    case 'note':
      need(block.text, 'text');
      break;
    case 'list':
      if (block.items.length === 0) add('a list has no items');
      block.items.forEach((item) => need(item, 'items'));
      break;
    case 'code':
      need(block.code, 'code');
      break;
    case 'formula':
      need(block.formula, 'formula');
      break;
    case 'image':
      need(block.alt, 'alt');
      if (!isSafeSource(block.src)) add(`image source '${block.src}' must be a path inside public/ or an https address`);
      if (!Number.isInteger(block.lines) || block.lines < 3 || block.lines > 14) add("image 'lines' must be a whole number from 3 to 14");
      break;
    case 'sketch':
      need(block.alt, 'alt');
      if (!isSafeSvg(block.svg)) add('a sketch must be one <svg> without scripts, styles, pictures or outside links');
      break;
    case 'links':
      if (block.items.length === 0) add('a links block has no links');
      block.items.forEach(({ label, href }) => {
        need(label, 'label');
        if (!isSafeLink(href)) add(`link '${href}' is not allowed`);
      });
      break;
    case 'flow':
      if (block.steps.length < 2 || block.steps.length > 5) add('a flow needs 2 to 5 steps');
      block.steps.forEach(({ label }) => {
        need(label, 'label');
        if (label.length > 26) add(`flow step '${label}' is longer than 26 characters`);
      });
      break;
    case 'chart':
      need(block.alt, 'alt');
      if (block.values.length < 2 || block.values.length > 8) add('a chart needs 2 to 8 values');
      if (block.values.some(({ value }) => !Number.isFinite(value) || value < 0)) add('chart values must be 0 or more');
      break;
  }
}

/** Everything that is wrong with a handnote, in words. An empty list means it is fine. */
export function validateHandnote(note: Handnote): string[] {
  const problems: string[] = [];
  const add = (problem: string) => problems.push(`${note.slug || '(no slug)'}: ${problem}`);

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(note.slug)) add("'slug' must be the project's slug, such as jarvis-ai");
  for (const name of ['title', 'author'] as const) {
    if (!note[name].trim()) add(`'${name}' is empty`);
    if (note[name].length > LONGEST_NAME) add(`'${name}' is longer than ${LONGEST_NAME} characters`);
  }
  for (const name of ['coverColor', 'spineColor'] as const) {
    const color = note[name];
    if (color !== undefined && !/^#[0-9a-f]{6}$/i.test(color)) add(`'${name}' must be a color such as #1d3a8f`);
  }
  if (note.pages.length < 1 || note.pages.length > MOST_PAGES) add(`needs 1 to ${MOST_PAGES} pages`);

  const first = 1 + countContentsPages(note);
  note.pages.forEach((page, i) => {
    const addHere = (problem: string) => add(`page ${first + i} ${problem}`);
    if (!page.title.trim()) addHere("'title' is empty");
    if (page.title.length > LONGEST_PAGE_TITLE) addHere(`'title' is longer than ${LONGEST_PAGE_TITLE} characters`);
    if (JSON.stringify(page).includes('TODO')) addHere('still has a TODO');
    if ('scan' in page) {
      if (!page.scan.alt.trim()) addHere("'alt' of the scan is empty");
      if (!isSafeSource(page.scan.src)) addHere(`scan source '${page.scan.src}' must be a path inside public/ or an https address`);
      return;
    }
    if (page.blocks.length === 0) addHere('has no blocks');
    page.blocks.forEach((block) => checkBlock(block, addHere));
  });
  return problems;
}
