export type HandnoteBlock =
  | { type: 'text'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'code'; code: string }
  /** `lines` is the height in ruled lines. */
  | { type: 'image'; src: string; alt: string; lines: number; caption?: string }
  /** SVG written by hand in the repo. */
  | { type: 'sketch'; svg: string; alt: string }
  /** A yellow sticky note. */
  | { type: 'note'; text: string }
  | { type: 'links'; items: { label: string; href: string }[] }
  /** Boxes with arrows, drawn by themselves. `arrow` is written beside the arrow to the next box, and `loop`
   *  beside one that goes from the last box back to the first, as in an agent that tries again. */
  | { type: 'flow'; steps: { label: string; arrow?: string }[]; loop?: string }
  /** A small hand-drawn chart. `highlight` is the position of the value in red. */
  | { type: 'chart'; kind: 'bar' | 'line'; values: { label: string; value: number }[]; alt: string; unit?: string; highlight?: number }
  /** `^{2}` goes up and `_{i}` goes down. */
  | { type: 'formula'; formula: string; meaning?: string };

export type HandnotePage =
  | { title: string; blocks: HandnoteBlock[] }
  /** A photo or scan of a real handwritten page. `transcript` is for search engines and screen readers. */
  | { title: string; scan: { src: string; alt: string; transcript?: string } };

export interface Handnote {
  /** The slug of the project it belongs to. */
  slug: string;
  title: string;
  author: string;
  coverColor?: string;
  spineColor?: string;
  pages: HandnotePage[];
}

export interface ContentsEntry {
  title: string;
  page: number;
}

/** One side of paper. Its place in the list is its page number, so the front cover is 0. */
export type Sheet =
  | { kind: 'front' | 'back'; note: Handnote }
  | { kind: 'contents'; entries: ContentsEntry[]; isContinued: boolean }
  | { kind: 'page'; page: HandnotePage }
  | { kind: 'blank' };
