import { isSafeSvg, parseFormula, parseInline } from './content.ts';
import { drawChart, drawFlow, DRAWING_WIDTH, LINE, type Drawing } from './drawings.ts';
import type { HandnoteBlock, Sheet } from './types.ts';

export type Side = 'left' | 'right';

const SVG = 'http://www.w3.org/2000/svg';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function addInline(parent: HTMLElement, text: string): HTMLElement {
  for (const { text: words, mark } of parseInline(text)) {
    parent.append(mark ? element(mark === 'highlight' ? 'mark' : 'em', '', words) : words);
  }
  return parent;
}

const setLines = (node: HTMLElement | SVGElement, lines: number) => node.style.setProperty('--hn-lines', String(lines));

function renderDrawing({ lines, paths, texts }: Drawing, alt: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${DRAWING_WIDTH} ${(lines * LINE).toFixed(1)}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', alt);
  for (const { d, isRed } of paths) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    if (isRed) path.setAttribute('class', 'r');
    svg.append(path);
  }
  for (const { text, x, y, anchor, isRed, turn } of texts) {
    const node = document.createElementNS(SVG, 'text');
    node.setAttribute('x', x.toFixed(1));
    node.setAttribute('y', y.toFixed(1));
    if (anchor) node.setAttribute('text-anchor', anchor);
    if (isRed) node.setAttribute('class', 'r');
    if (turn) node.setAttribute('transform', `rotate(${turn} ${x.toFixed(1)} ${y.toFixed(1)})`);
    node.textContent = text;
    svg.append(node);
  }
  setLines(svg, lines);
  return svg;
}

/** Drawings by hand are the one place where markup is read. They are checked, and never put in as text. */
function renderSketch(markup: string, alt: string): Node {
  const parsed = isSafeSvg(markup) ? new DOMParser().parseFromString(markup.includes('xmlns=') ? markup : markup.replace('<svg', `<svg xmlns="${SVG}"`), 'image/svg+xml') : null;
  const svg = parsed?.documentElement;
  if (!(svg instanceof SVGSVGElement) || parsed?.querySelector('parsererror')) return element('p', '', alt);
  const node = document.importNode(svg, true);
  const { width, height } = node.viewBox.baseVal;
  node.setAttribute('role', 'img');
  node.setAttribute('aria-label', alt);
  // A whole number of lines, so that the text below stays on the rules.
  setLines(node, Math.max(1, Math.round(((height / width) * DRAWING_WIDTH) / LINE)));
  return node;
}

/** What a flow says, in words. */
export const describeFlow = ({ steps, loop }: Extract<HandnoteBlock, { type: 'flow' }>) =>
  steps.map(({ label, arrow }, i) => (i < steps.length - 1 ? `${label}, then${arrow ? ` (${arrow})` : ''} ` : label)).join('') +
  (loop ? `, and back to ${steps[0].label} (${loop})` : '');

/** The address of a picture: a path inside `public/`, or a whole https address. */
export const resolveSource = (src: string) => (src.startsWith('https://') ? src : import.meta.env.BASE_URL + src);

function renderBlock(block: HandnoteBlock): Node {
  switch (block.type) {
    case 'text':
      return addInline(element('p'), block.text);
    case 'note':
      return addInline(element('p', 'hn-sticky'), block.text);
    case 'list': {
      const list = element(block.ordered ? 'ol' : 'ul');
      list.append(...block.items.map((item) => addInline(element('li'), item)));
      return list;
    }
    case 'code':
      return element('pre', '', block.code);
    case 'formula': {
      const box = element('p', 'hn-formula');
      const line = element('span');
      for (const { text, place } of parseFormula(block.formula)) line.append(place ? element(place === 'up' ? 'sup' : 'sub', '', text) : text);
      box.append(line);
      if (block.meaning) box.append(element('small', '', block.meaning));
      return box;
    }
    case 'image': {
      const figure = element('figure', 'hn-photo');
      setLines(figure, block.lines);
      const image = element('img');
      Object.assign(image, { src: resolveSource(block.src), alt: block.alt, decoding: 'async', draggable: false });
      figure.append(image);
      if (block.caption) figure.append(element('figcaption', '', block.caption));
      return figure;
    }
    case 'sketch':
      return renderSketch(block.svg, block.alt);
    case 'flow':
      return renderDrawing(drawFlow(block), describeFlow(block));
    case 'chart':
      return renderDrawing(drawChart(block), block.alt);
    case 'links': {
      const list = element('p', 'hn-links');
      for (const { label, href } of block.items) {
        const link = element('a', '', label);
        link.href = href;
        if (/^https?:/.test(href)) Object.assign(link, { target: '_blank', rel: 'noopener noreferrer' });
        list.append(link);
      }
      return list;
    }
  }
}

/** A small neural network, drawn on the covers. */
const COVER_DOTS = [
  [[70, 226], [70, 262], [70, 298]],
  [[112, 214], [112, 244], [112, 274], [112, 304]],
  [[154, 226], [154, 262], [154, 298]],
  [[194, 262]],
];

function renderCoverDrawing(): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 220 320');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('aria-hidden', 'true');
  const lines = document.createElementNS(SVG, 'path');
  lines.setAttribute('class', 'hn-cover-lines');
  lines.setAttribute(
    'd',
    COVER_DOTS.slice(1).flatMap((layer, i) => COVER_DOTS[i].flatMap(([ax, ay]) => layer.map(([bx, by]) => `M${ax + 5} ${ay}L${bx - 5} ${by}`))).join('')
  );
  const dots = document.createElementNS(SVG, 'path');
  dots.setAttribute('d', COVER_DOTS.flat().map(([x, y]) => `M${x - 4.5} ${y}a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0`).join(''));
  svg.append(lines, dots);
  return svg;
}

/** One side of paper as the visitor sees it. `getHref` gives the address of a page, for the contents. */
export function renderPage(sheet: Sheet, page: number, side: Side, getHref: (page: number) => string): HTMLElement {
  const paper = element('article', `hn-page hn-page--${side}`);
  if (sheet.kind === 'front' || sheet.kind === 'back') {
    const { title, author, coverColor, spineColor } = sheet.note;
    paper.classList.add('hn-cover');
    if (coverColor) paper.style.setProperty('--hn-cover', coverColor);
    if (spineColor) paper.style.setProperty('--hn-spine', spineColor);
    paper.append(renderCoverDrawing());
    if (sheet.kind === 'front') {
      const label = element('div', 'hn-label');
      label.append(element('b', '', title), element('span', '', 'Project handnote'), element('span', '', `By: ${author}`));
      paper.append(label);
    }
    return paper;
  }

  const content = element('div', 'hn-content');
  paper.append(content);
  if (sheet.kind === 'contents') {
    content.append(element('h2', '', sheet.isContinued ? 'And more inside' : "What's inside"));
    const list = element('div', 'hn-contents');
    for (const entry of sheet.entries) {
      const link = element('a');
      link.href = getHref(entry.page);
      link.dataset.page = String(entry.page);
      link.append(element('span', '', entry.title), element('span', '', String(entry.page)));
      list.append(link);
    }
    content.append(list);
  } else if (sheet.kind === 'page' && 'scan' in sheet.page) {
    paper.classList.add('hn-page--scan');
    const image = element('img');
    Object.assign(image, { src: resolveSource(sheet.page.scan.src), alt: sheet.page.scan.alt, decoding: 'sync', draggable: false });
    content.append(image);
  } else if (sheet.kind === 'page' && 'blocks' in sheet.page) {
    content.append(element('h2', '', sheet.page.title), ...sheet.page.blocks.map(renderBlock));
  }
  paper.append(element('span', 'hn-number', String(page)));
  return paper;
}
