import { createStore } from './createStore';
import { goToSection } from './scrollControl';
import type { ProjectFilterId } from './portfolioFilters';

export interface ProjectsView {
  filter: ProjectFilterId;
  query: string;
  skill: string | null;
  showAll: boolean;
}

/** What the Projects section shows. Kept outside the section so it survives a visit to a case study. */
export const projectsView = createStore<ProjectsView>({
  filter: 'all',
  query: '',
  skill: null,
  showAll: false,
});

export function updateProjectsView(patch: Partial<ProjectsView>): void {
  projectsView.set({ ...projectsView.get(), ...patch });
}

/** Shows only the projects that use a skill, and scrolls to them. */
export function showProjectsWithSkill(skill: string): void {
  updateProjectsView({ filter: 'all', query: '', skill });
  // The new list makes ScrollTrigger measure the page on the next frame, which would stop a
  // smooth scroll that is already running. This starts one frame later.
  requestAnimationFrame(() => requestAnimationFrame(() => goToSection('projects')));
}
