import type { ProjectItem } from '../types/portfolio';

/** Shows what a project with a handnote looks like. Only while developing, never on the live site. */
export const DEMO_PROJECT: ProjectItem = {
  title: 'Digit Reader (Demo)',
  subtitle: 'Sample project for the handnote · only visible in npm run dev',
  description:
    'A small neural network that reads handwritten digits in the browser, from the About section of this portfolio. This sample project exists to show the handnote in a case study.\n\nTrained on MNIST with NumPy and stored in 7 KB.',
  tags: ['Machine Learning', 'NumPy', 'TypeScript', 'Canvas 2D'],
  role: 'Sample',
  github: null,
  live: null,
  accent: '#38bdf8',
};
