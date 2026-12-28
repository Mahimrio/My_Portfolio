export interface SectionTitle {
  /** The plain name. Screen readers hear it before the line. */
  name: string;
  /** Types itself out above the title. */
  command: string;
  line: string;
  /** The end of the line, set in the italic serif. */
  accent: string;
}

/** Every section has a title of its own, with a terminal command that names the section. */
export const SECTION_TITLES = {
  about: { name: 'About Me', command: 'whoami', line: 'Half hardware,', accent: 'half web.' },
  education: { name: 'Education', command: 'cat education.txt', line: 'Where I', accent: 'learned it.' },
  skills: { name: 'Technical Skills', command: 'ls skills/', line: 'Tools I', accent: 'reach for.' },
  strengths: { name: 'Strengths', command: 'man mahim', line: 'How I', accent: 'work.' },
  achievements: { name: 'Achievements', command: 'git log achievements', line: 'Built under', accent: 'a deadline.' },
  projects: { name: 'My Projects', command: 'npm run projects', line: 'Things you can', accent: 'play with.' },
  research: { name: 'Research', command: 'grep -r "why"', line: 'No answer without', accent: 'a why.' },
  certificates: { name: 'Certifications', command: 'open certificates/', line: 'Signed', accent: 'and dated.' },
  moments: { name: 'Moments', command: 'history | tail -6', line: 'Days that', accent: 'counted.' },
  contact: { name: 'Get In Touch', command: 'ping mahim', line: 'Got an idea?', accent: 'Tell me.' },
  socials: { name: 'Connect with Me', command: 'curl mahim/links', line: 'Find me', accent: 'elsewhere.' },
} satisfies Record<string, SectionTitle>;
