/** A page is 22em wide and 32em tall. */
export const PAGE_EM = { width: 22, height: 32 };
/** Below this width of the stage only one page shows. */
export const TWO_PAGES_FROM = 660;
const WIDEST = 500;
/** How far the spine follows behind the free edge of a bending page. */
const LAG = 0.42;

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/** The width of one page. It is a multiple of the number of strips, so that they meet without gaps. */
export function getPageWidth(stageWidth: number, stageHeight: number, isSingle: boolean, strips: number): number {
  const room = isSingle ? stageWidth - 40 : (stageWidth - 56) / 2;
  const width = Math.min(room, (stageHeight - 36) / (PAGE_EM.height / PAGE_EM.width) / 1.1, WIDEST);
  return Math.max(0, Math.floor(width / strips) * strips);
}

/** The angle of every strip, in degrees, when a page is turned from 0, on the right, to 1, on the left. */
export function getStripAngles(progress: number, strips: number, isStiff: boolean): number[] {
  const lag = isStiff ? 0 : LAG;
  return Array.from({ length: strips }, (_, i) => {
    const u = clamp(progress * (1 + lag) - lag * (1 - i / (strips - 1)));
    return 180 * u * u * (3 - 2 * u);
  });
}

// A position is a page number where one page shows, and a spread where two do: 0 is the closed front cover.

export const getLastPosition = (pageCount: number, isSingle: boolean) => (isSingle ? pageCount - 1 : pageCount / 2);

export const toPosition = (page: number, isSingle: boolean) => (isSingle ? page : Math.ceil(page / 2));

/** The pages that show at a position, from left to right. */
export function getPages(position: number, pageCount: number, isSingle: boolean): number[] {
  if (isSingle) return [position];
  return [2 * position - 1, 2 * position].filter((page) => page >= 0 && page < pageCount);
}
