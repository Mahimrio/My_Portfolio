import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runnerImport, type Plugin, type ResolvedConfig } from 'vite';
import { FALLBACK_PROJECTS } from '../src/data/fallbackData.ts';
import { validateHandnote, withoutMarks } from '../src/handnote/content.ts';
import type { Handnote } from '../src/handnote/types.ts';
import { toProjectSlug } from '../src/lib/projectSlug.ts';

const ORIGIN = 'https://mahimrio.github.io';
const AUTHOR = 'Mahim Abdullah Rianto';

type Project = Pick<
  (typeof FALLBACK_PROJECTS)[number],
  'title' | 'subtitle' | 'description' | 'tags' | 'github' | 'live'
>;

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The start of the description, cut at a word, for search results and link previews. */
function summarize(text: string, limit = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  return `${clean.slice(0, limit - 1).replace(/[\s,;:.–—-]+\S*$/, '')}…`;
}

/** Projects as edited in the admin panel, or the ones in the code when the database cannot be read. */
async function loadProjects(config: ResolvedConfig): Promise<Project[]> {
  const url = config.env.VITE_SUPABASE_URL?.trim();
  const key = config.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return FALLBACK_PROJECTS;
  try {
    const response = await fetch(
      `${url}/rest/v1/projects?select=title,subtitle,description,tags,github,live&order=sort_order`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(10_000) }
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const projects = (await response.json()) as Project[];
    if (projects.length === 0) return FALLBACK_PROJECTS;
    const seen = new Set(projects.map((item) => toProjectSlug(item.title)));
    const missing = FALLBACK_PROJECTS.filter((item) => !seen.has(toProjectSlug(item.title)));
    return missing.length > 0 ? [...projects, ...missing] : projects;
  } catch (error) {
    config.logger.warn(`Project pages use the projects in the code. Supabase: ${String(error)}`);
    return FALLBACK_PROJECTS;
  }
}

function replaceOnce(html: string, pattern: RegExp, replacement: string): string {
  if (!pattern.test(html)) throw new Error(`index.html no longer contains ${pattern}`);
  return html.replace(pattern, () => replacement);
}

const setMeta = (html: string, attribute: 'name' | 'property', key: string, value: string) =>
  replaceOnce(
    html,
    new RegExp(`<meta ${attribute}="${key}" content="[^"]*"\\s*/?>`),
    `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`
  );

/** Reads and checks every handnote. A mistake in one stops the build here instead of showing on the site. */
async function loadHandnotes(root: string): Promise<Map<string, Handnote>> {
  const folder = join(root, 'src/content/handnotes');
  const notes = new Map<string, Handnote>();
  const problems: string[] = [];
  const read = async (path: string, isPublished: boolean) => {
    for (const file of readdirSync(join(root, path)).filter((name) => name.endsWith('.ts'))) {
      const { default: note } = (await runnerImport<{ default: Handnote }>(join(root, path, file))).module;
      problems.push(...validateHandnote(note));
      if (`${note.slug}.ts` !== file) problems.push(`${file}: the file must be named ${note.slug}.ts`);
      if (isPublished) notes.set(note.slug, note);
    }
  };
  if (existsSync(folder)) await read('src/content/handnotes', true);
  if (existsSync(join(folder, 'demo'))) await read('src/content/handnotes/demo', false);
  if (problems.length > 0) throw new Error(`Handnotes have mistakes:\n${problems.join('\n')}`);
  return notes;
}

/** The words of a handnote, for search engines and visitors without JavaScript. */
function renderHandnoteText(note: Handnote): string {
  const tag = (name: string, text: string) => `<${name}>${escapeHtml(withoutMarks(text))}</${name}>`;
  const pages = note.pages.map((page) => {
    if ('scan' in page) return tag('h3', page.title) + tag('p', page.scan.transcript ?? page.scan.alt);
    const blocks = page.blocks.map((block) => {
      switch (block.type) {
        case 'text':
        case 'note':
          return tag('p', block.text);
        case 'list':
          return `<ul>${block.items.map((item) => tag('li', item)).join('')}</ul>`;
        case 'code':
          return `<pre>${escapeHtml(block.code)}</pre>`;
        case 'formula':
          return tag('p', block.meaning ?? block.formula);
        case 'flow':
          return tag('p', block.steps.map(({ label }) => label).join(', then '));
        case 'links':
          return block.items.map(({ label, href }) => `<p><a href="${escapeHtml(href)}">${escapeHtml(label)}</a></p>`).join('');
        default:
          return tag('p', block.alt);
      }
    });
    return tag('h3', page.title) + blocks.join('');
  });
  return `<h2>Handnote: ${escapeHtml(note.title)}</h2>${pages.join('')}`;
}

function renderPage(template: string, project: Project, url: string, image: string, note?: Handnote): string {
  const heading = `${project.title}: ${project.subtitle}`;
  const description = summarize(project.description);
  const alt = `${project.title}, a project by ${AUTHOR}`;

  let html = replaceOnce(
    template,
    /<title>[^<]*<\/title>/,
    `<title>${escapeHtml(`${project.title} — Case Study | ${AUTHOR}`)}</title>`
  );
  html = replaceOnce(html, /<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`);
  html = setMeta(html, 'name', 'description', description);
  html = setMeta(html, 'name', 'keywords', [project.title, ...project.tags, AUTHOR].join(', '));
  html = setMeta(html, 'property', 'og:type', 'article');
  html = setMeta(html, 'property', 'og:title', heading);
  html = setMeta(html, 'property', 'og:description', description);
  html = setMeta(html, 'property', 'og:url', url);
  html = setMeta(html, 'property', 'og:image', image);
  html = setMeta(html, 'property', 'og:image:alt', alt);
  html = setMeta(html, 'name', 'twitter:title', heading);
  html = setMeta(html, 'name', 'twitter:description', description);
  html = setMeta(html, 'name', 'twitter:image', image);
  html = setMeta(html, 'name', 'twitter:image:alt', alt);

  const data = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.title,
    headline: heading,
    description,
    url,
    image,
    keywords: project.tags.join(', '),
    author: { '@type': 'Person', name: AUTHOR, url: `${ORIGIN}/My_Portfolio/` },
    ...(project.live || project.github
      ? { sameAs: [project.live, project.github].filter(Boolean) }
      : {}),
  };
  const jsonLd = JSON.stringify(data).replace(/</g, '\\u003c');
  html = html.replace('</head>', () => `  <script type="application/ld+json">${jsonLd}</script>\n  </head>`);

  const paragraphs = project.description
    .split(/\n{2,}/)
    .map((text) => `<p>${escapeHtml(text.trim())}</p>`)
    .join('');
  return html.replace(
    '<div id="root"></div>',
    () =>
      `<div id="root"></div>\n    <noscript><h1>${escapeHtml(project.title)}</h1><p>${escapeHtml(project.subtitle)}</p>${paragraphs}${note ? renderHandnoteText(note) : ''}</noscript>`
  );
}

/**
 * GitHub Pages only serves files, so every project gets a real one at projects/<slug>/index.html.
 * Each is the normal site with that project's own title, text and share image.
 * Also writes a sitemap, and a 404 page that still opens projects added after the last deploy.
 */
export function projectPages(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'project-pages',
    apply: 'build',
    configResolved(resolved) {
      config = resolved;
    },
    closeBundle: {
      sequential: true,
      order: 'post',
      async handler() {
        const outDir = join(config.root, config.build.outDir);
        const template = readFileSync(join(outDir, 'index.html'), 'utf8');
        const home = ORIGIN + config.base;
        const urls = [home];
        const notes = await loadHandnotes(config.root);

        for (const project of await loadProjects(config)) {
          const slug = toProjectSlug(project.title);
          if (!slug) continue;
          const url = `${home}projects/${slug}/`;
          const share = `projects/share/${slug}.jpg`;
          const image = home + (existsSync(join(outDir, share)) ? share : 'og-card.jpg');
          const folder = join(outDir, 'projects', slug);
          mkdirSync(folder, { recursive: true });
          writeFileSync(join(folder, 'index.html'), renderPage(template, project, url, image, notes.get(slug)));
          notes.delete(slug);
          urls.push(url);
        }

        if (notes.size > 0) throw new Error(`Handnotes without a project: ${[...notes.keys()].join(', ')}`);

        writeFileSync(
          join(outDir, 'sitemap.xml'),
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
            .map((url) => `  <url><loc>${url}</loc></url>`)
            .join('\n')}\n</urlset>\n`
        );
        writeFileSync(
          join(outDir, '404.html'),
          replaceOnce(template, /<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex" />')
        );
        config.logger.info(`Wrote ${urls.length - 1} project pages, sitemap.xml and 404.html`);
      },
    },
  };
}
