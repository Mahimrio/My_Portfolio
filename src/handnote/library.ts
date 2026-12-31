import type { Handnote } from './types.ts';

type Load = () => Promise<{ default: Handnote }>;

// One file per project, named after its slug. Adding the file is all it takes.
const files: Record<string, Load> = {
  ...import.meta.glob<{ default: Handnote }>('../content/handnotes/*.ts'),
  ...(import.meta.env.DEV ? import.meta.glob<{ default: Handnote }>('../content/handnotes/demo/*.ts') : {}),
};
const notes = new Map(Object.entries(files).map(([path, load]) => [path.split('/').pop()!.replace('.ts', ''), load]));

export const hasHandnote = (slug: string): boolean => notes.has(slug);

export const loadHandnote = (slug: string): Promise<Handnote> => {
  const load = notes.get(slug);
  return load ? load().then((module) => module.default) : Promise.reject(new Error(`No handnote for ${slug}`));
};
