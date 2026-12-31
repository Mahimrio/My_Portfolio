# Writing a handnote

A handnote is a notebook inside a project's case study. Visitors turn its pages, or read it as text.

## Add one

1. Copy the example below to `src/content/handnotes/<slug>.ts`. The slug is the one in the project's address, such as `jarvis-ai`.
2. Write the pages.
3. Run `npm run dev` and open `/My_Portfolio/projects/<slug>/#/handnote`. The browser console names every page that is too long.
4. Run `npm run build`. It stops and says what is wrong when a note has a mistake, or when its project does not exist.

Nothing else is needed. The notebook, the menu entry in the case study and the `Handnote` link on the project appear by themselves. To remove a handnote, delete its file.

```ts
import type { Handnote } from '../../handnote/types.ts';

const note: Handnote = {
  slug: 'my-project',
  title: 'My project',
  author: 'Mahim Abdullah Rianto',
  // coverColor: '#0f766e',
  // spineColor: '#f59e0b',
  pages: [
    { title: 'Why I built it', blocks: [{ type: 'text', text: 'One honest reason.' }] },
  ],
};

export default note;
```

## From a PDF of handwritten notes

```
python scripts/handnote_from_pdf.py "path/to/notes.pdf" my-project "My project"
python scripts/handnote_from_pdf.py "path/to/notes.pdf" my-project "My project" --pages 1-8,10
```

It makes one picture per page in `public/handnotes/my-project/` and a draft note with every page in order. Then:

1. Look at every picture.
2. Replace each `TODO`: a short title for the contents page, an `alt`, and a `transcript` of what is written there. The build stops while a `TODO` is left.
3. Check the notebook in `npm run dev`. Visitors open a page in full size with `Open page 2 large`.

The PDF itself is not published. Needs `pip install pymupdf pillow`.

## Photos of real handwritten pages

Put the pictures in `public/handnotes/<slug>/`. A page that is only a scan fills the paper from edge to edge:

```ts
{ title: 'Agent loop, first idea', scan: { src: 'handnotes/my-project/page-1.webp', alt: 'Sketch of the agent loop', transcript: 'The words on the page' } }
```

Paper is 22 wide and 32 tall (11:16). Crop to that shape, use WebP, at most 1200px wide and 200 KB. `transcript` is for search engines and screen readers. Scans and typed pages can be mixed.

## Blocks

| Block | Example |
|---|---|
| Text | `{ type: 'text', text: 'Normal, ==yellow== and **red pen**.' }` |
| List | `{ type: 'list', items: ['one', 'two'], ordered: true }` |
| Code | `{ type: 'code', code: 'q = round(w / s)' }`, about 34 characters a line |
| Flow | `{ type: 'flow', steps: [{ label: 'Plan', arrow: 'tool call' }, { label: 'Act' }], loop: 'not done yet' }`, 2 to 5 steps. `loop` draws an arrow back to the start, for agents and training |
| Chart | `{ type: 'chart', kind: 'line', values: [{ label: 'run 1', value: 0.82 }], unit: '%', highlight: 0, alt: '...' }`, 2 to 8 values, `bar` or `line` |
| Formula | `{ type: 'formula', formula: 'y = w_{1} x^{2}', meaning: 'in words' }` |
| Sticky note | `{ type: 'note', text: 'Remember this' }`, at the foot of the page |
| Picture | `{ type: 'image', src: 'handnotes/my-project/x.webp', alt: '...', lines: 7, caption: '...' }`, 3 to 14 lines tall |
| Own drawing | `{ type: 'sketch', svg: '<svg viewBox="0 0 280 120">...</svg>', alt: '...' }`. Paths are blue, and red with `class="r"` |
| Links | `{ type: 'links', items: [{ label: 'Code', href: 'https://...' }] }` |

## Limits

- 1 to 60 pages. Titles of pages: 28 characters. Title and author: 40.
- A page has about 16 lines under its title. Text leaves one empty line after it, a flow of 4 steps takes 12 lines and a chart 9.
- When a page is too long, move a block to the next page. Text never shrinks.
- The contents page and page numbers make themselves.

## A good order

Why I built it, How it works (flow), The model or the agent (formula, flow with a loop), Data, Results (chart), Hardest problem, What I'd change, Links.

Only true facts. Never invent numbers, results or quotes.
