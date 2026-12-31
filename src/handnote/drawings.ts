import type { HandnoteBlock } from './types.ts';

// Drawings that make themselves from words and numbers. Everything is slightly uneven, as if drawn with a pen, and
// always in the same way for the same content.

export const DRAWING_WIDTH = 280;
/** The text area of a page is 17.8em wide and a ruled line is 1.6em tall. */
export const LINE = (DRAWING_WIDTH / 17.8) * 1.6;

export interface Drawing {
  /** Height in ruled lines. */
  lines: number;
  paths: { d: string; isRed?: boolean }[];
  texts: { text: string; x: number; y: number; anchor?: 'middle' | 'start' | 'end'; isRed?: boolean; turn?: number }[];
}

const round = (value: number) => Math.round(value * 10) / 10;

function createWobble(seed: number) {
  let state = seed * 7919 + 13;
  return (amount: number) => {
    state = (state * 48271) % 2147483647;
    return (state / 2147483647 - 0.5) * 2 * amount;
  };
}

const boxPath = (x: number, y: number, w: number, h: number, wobble: (amount: number) => number) => {
  const at = (px: number, py: number) => `${round(px + wobble(2))} ${round(py + wobble(1.6))}`;
  return `M${at(x, y)}Q${at(x + w / 2, y - 3)} ${at(x + w, y)}Q${at(x + w + 3, y + h / 2)} ${at(x + w, y + h)}Q${at(x + w / 2, y + h + 3)} ${at(x, y + h)}Q${at(x - 3, y + h / 2)} ${at(x, y - 1)}`;
};

const arrowDown = (x: number, from: number, to: number, wobble: (amount: number) => number) =>
  `M${round(x + wobble(1.5))} ${round(from)}Q${round(x + wobble(4))} ${round((from + to) / 2)} ${round(x)} ${round(to)}M${round(x - 7)} ${round(to - 9)}L${round(x)} ${round(to)}L${round(x + 7)} ${round(to - 9)}`;

export function drawFlow({ steps, loop }: Extract<HandnoteBlock, { type: 'flow' }>): Drawing {
  const wobble = createWobble(steps.length + (loop?.length ?? 0));
  const drawing: Drawing = { lines: steps.length * 3 - 1, paths: [], texts: [] };
  const [left, width] = loop ? [8, 206] : [30, 220];
  const middle = left + width / 2;
  const [top, tall] = [LINE * 0.18, LINE * 1.62];
  steps.forEach(({ label, arrow }, i) => {
    const y = i * 3 * LINE + top;
    drawing.paths.push({ d: boxPath(left, y, width, tall, wobble) });
    drawing.texts.push({ text: label, x: middle, y: y + tall / 2 + 6, anchor: 'middle' });
    if (i === steps.length - 1) return;
    drawing.paths.push({ d: arrowDown(middle - (arrow ? 44 : 0), y + tall + 5, y + 3 * LINE - 5, wobble) });
    if (arrow) drawing.texts.push({ text: arrow, x: middle - 30, y: y + tall + (3 * LINE - tall) / 2 + 5, isRed: true });
  });
  if (loop) {
    const [from, to] = [(steps.length - 1) * 3 * LINE + top + tall / 2, top + tall / 2];
    const edge = left + width;
    drawing.paths.push({
      d: `M${edge + 6} ${round(from)}Q${edge + 34} ${round(from - 4)} ${edge + 34} ${round(from - 34)}L${edge + 33} ${round(to + 34)}Q${edge + 34} ${round(to + 3)} ${edge + 7} ${round(to)}M${edge + 17} ${round(to - 8)}L${edge + 7} ${round(to)}L${edge + 17} ${round(to + 8)}`,
      isRed: true,
    });
    drawing.texts.push({ text: loop, x: edge + 52, y: (from + to) / 2, anchor: 'middle', isRed: true, turn: 90 });
  }
  return drawing;
}

export function drawChart({ kind, values, unit = '', highlight }: Extract<HandnoteBlock, { type: 'chart' }>): Drawing {
  const wobble = createWobble(values.length);
  const lines = 8;
  const [ground, top] = [LINE * (lines - 1.15), LINE * 1.1];
  const highest = Math.max(...values.map(({ value }) => value), 1e-9);
  const slot = (DRAWING_WIDTH - 12) / values.length;
  const drawing: Drawing = { lines, paths: [], texts: [] };
  const points = values.map(({ value }, i) => ({ x: 6 + slot * (i + 0.5), y: ground - (value / highest) * (ground - top) }));
  points.forEach(({ x, y }, i) => {
    const isRed = i === highlight;
    const half = Math.min(17, slot * 0.34);
    if (kind === 'bar') {
      drawing.paths.push({
        d: `M${round(x - half)} ${round(ground)}Q${round(x - half + wobble(1.5))} ${round((y + ground) / 2)} ${round(x - half + wobble(1.5))} ${round(y)}L${round(x + half)} ${round(y + wobble(1.5))}Q${round(x + half + wobble(1.5))} ${round((y + ground) / 2)} ${round(x + half)} ${round(ground)}`,
        isRed,
      });
    } else {
      drawing.paths.push({ d: `M${round(x - 3)} ${round(y)}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`, isRed });
      if (i > 0) drawing.paths.push({ d: `M${round(points[i - 1].x + 4)} ${round(points[i - 1].y)}L${round(x - 4)} ${round(y)}` });
    }
    drawing.texts.push({ text: `${values[i].value}${unit}`, x, y: y - 8, anchor: 'middle', isRed });
    drawing.texts.push({ text: values[i].label, x, y: ground + 19, anchor: 'middle' });
  });
  drawing.paths.push({ d: `M2 ${round(ground + 1)}Q140 ${round(ground - 2)} 278 ${round(ground + 1)}` });
  return drawing;
}
