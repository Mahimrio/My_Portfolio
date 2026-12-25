import { getProjectPreviewImage } from './projectPreviews';

type CaseStudyPage = typeof import('../components/pages/ProjectCaseStudyPage').default;

let loadedPage: CaseStudyPage | null = null;

export const loadCaseStudyPage = () =>
  import('../components/pages/ProjectCaseStudyPage').then((module) => {
    loadedPage = module.default;
    return module;
  });

/** The case study page, or null while its code has not arrived yet. */
export const getLoadedCaseStudyPage = (): CaseStudyPage | null => loadedPage;

/** Fetches the case study page and its screenshot early, so opening one feels instant. */
export function preloadCaseStudy(slug: string): void {
  loadCaseStudyPage().catch(() => undefined);
  const screenshot = getProjectPreviewImage(slug);
  if (screenshot) new Image().src = screenshot;
}
