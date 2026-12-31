import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildSheets, isSafeSvg, parseFormula, parseInline, validateHandnote } from '../src/handnote/content.ts';
import { drawChart, drawFlow } from '../src/handnote/drawings.ts';
import { getLastPosition, getPages, getPageWidth, getStripAngles, toPosition } from '../src/handnote/geometry.ts';
import type { Handnote, HandnoteBlock } from '../src/handnote/types.ts';

const createNote = (count: number, blocks: HandnoteBlock[] = [{ type: 'text', text: 'Hello' }]): Handnote => ({
  slug: 'test-note',
  title: 'Test',
  author: 'Somebody',
  pages: Array.from({ length: count }, (_, i) => ({ title: `Page ${i}`, blocks })),
});

test('parseInline finds both marks and keeps an unclosed one', () => {
  assert.deepEqual(parseInline('plain'), [{ text: 'plain' }]);
  assert.deepEqual(parseInline('a ==b== c **d**'), [{ text: 'a ' }, { text: 'b', mark: 'highlight' }, { text: ' c ' }, { text: 'd', mark: 'red' }]);
  assert.deepEqual(parseInline('a ==b'), [{ text: 'a ==b' }]);
});

test('parseFormula raises and lowers', () => {
  assert.deepEqual(parseFormula('w_{ij}x^{2}'), [{ text: 'w' }, { text: 'ij', place: 'down' }, { text: 'x' }, { text: '2', place: 'up' }]);
});

test('the book always has an even number of pages, and the contents point at the right ones', () => {
  for (const count of [1, 2, 9, 10, 14, 15, 30, 60]) {
    const sheets = buildSheets(createNote(count));
    assert.equal(sheets.length % 2, 0, `${count} pages`);
    assert.equal(sheets[0].kind, 'front');
    assert.equal(sheets.at(-1)?.kind, 'back');
    const entries = sheets.flatMap((sheet) => (sheet.kind === 'contents' ? sheet.entries : []));
    assert.equal(entries.length, count);
    for (const { title, page } of entries) {
      const sheet = sheets[page];
      assert.ok(sheet.kind === 'page' && sheet.page.title === title);
    }
  }
  assert.equal(buildSheets(createNote(15)).filter(({ kind }) => kind === 'contents').length, 2);
  assert.equal(buildSheets(createNote(60)).filter(({ kind }) => kind === 'contents').length, 5);
});

test('validateHandnote accepts a good note and names every problem', () => {
  assert.deepEqual(validateHandnote(createNote(3)), []);
  const rejects = (block: HandnoteBlock, words: RegExp) => {
    const problems = validateHandnote(createNote(1, [block]));
    assert.equal(problems.length > 0, true, JSON.stringify(block));
    assert.match(problems.join('\n'), words);
    assert.match(problems[0], /^test-note: page 2 /);
  };
  rejects({ type: 'links', items: [{ label: 'x', href: 'javascript:alert(1)' }] }, /not allowed/);
  rejects({ type: 'links', items: [{ label: 'x', href: 'data:text/html,x' }] }, /not allowed/);
  rejects({ type: 'links', items: [{ label: 'x', href: '//evil.example' }] }, /not allowed/);
  rejects({ type: 'image', src: 'a.webp', alt: '', lines: 5 }, /'alt'/);
  rejects({ type: 'image', src: 'a.webp', alt: 'x', lines: 2 }, /3 to 14/);
  rejects({ type: 'sketch', svg: '<svg><script>1</script></svg>', alt: 'x' }, /sketch/);
  rejects({ type: 'flow', steps: [{ label: 'one' }] }, /2 to 5/);
  rejects({ type: 'chart', kind: 'bar', values: [{ label: 'a', value: -1 }, { label: 'b', value: 1 }], alt: 'x' }, /0 or more/);
  assert.match(validateHandnote({ ...createNote(1), slug: 'Not A Slug' })[0], /slug/);
  assert.match(validateHandnote({ ...createNote(1), coverColor: 'blue' })[0], /coverColor/);
  assert.match(validateHandnote({ ...createNote(1), title: 'x'.repeat(41) })[0], /longer than 40/);
  assert.match(validateHandnote(createNote(0))[0], /1 to 60/);
  assert.match(validateHandnote(createNote(1, [{ type: 'text', text: 'TODO' }]))[0], /page 2 still has a TODO/);
  const long = createNote(1);
  long.pages[0].title = 'x'.repeat(29);
  assert.match(validateHandnote(long)[0], /page 2 'title' is longer than 28/);
});

test('isSafeSvg refuses everything that could run or load', () => {
  assert.ok(isSafeSvg('<svg viewBox="0 0 1 1"><path d="M0 0"/><use href="#a"/></svg>'));
  for (const bad of ['<svg onload="x"/>', '<svg><foreignObject/></svg>', '<svg><use href="https://x.y/#a"/></svg>', '<svg><path fill="url(https://x.y)"/></svg>', '<p>no</p>']) {
    assert.equal(isSafeSvg(bad), false, bad);
  }
});

test('strips never bend outside 0 to 180 degrees', () => {
  for (const isStiff of [true, false]) {
    for (let progress = 0; progress <= 1.0001; progress += 0.05) {
      const angles = getStripAngles(progress, 18, isStiff);
      assert.ok(angles.every((angle) => angle >= 0 && angle <= 180));
    }
    assert.ok(getStripAngles(0, 18, isStiff).every((angle) => angle === 0));
    assert.ok(getStripAngles(1, 18, isStiff).every((angle) => Math.abs(angle - 180) < 1e-9));
  }
});

test('every page can be reached, with one page and with two', () => {
  for (const isSingle of [true, false]) {
    for (let page = 0; page < 12; page++) {
      const position = toPosition(page, isSingle);
      assert.ok(position <= getLastPosition(12, isSingle));
      assert.ok(getPages(position, 12, isSingle).includes(page), `page ${page}`);
    }
  }
});

test('the page width is a multiple of the strips and never negative', () => {
  assert.equal(getPageWidth(1200, 760, false, 18) % 18, 0);
  assert.equal(getPageWidth(390, 700, true, 12) % 12, 0);
  assert.equal(getPageWidth(0, 0, true, 12), 0);
});

test('drawings are the same every time and contain only numbers', () => {
  const flow = { type: 'flow', steps: [{ label: 'Plan', arrow: 'goal' }, { label: 'Act' }], loop: 'again' } as const;
  assert.deepEqual(drawFlow({ ...flow, steps: [...flow.steps] }), drawFlow({ ...flow, steps: [...flow.steps] }));
  const chart = drawChart({ type: 'chart', kind: 'line', values: [{ label: 'a', value: 0 }, { label: 'b', value: 0 }], alt: 'x' });
  assert.ok(chart.paths.every(({ d }) => !d.includes('NaN')));
});
