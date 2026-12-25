import type { AchievementItem, CertificateItem, ProjectItem, SkillItem } from '../types/portfolio';

export interface PortfolioData {
  projects: ProjectItem[];
  certificates: CertificateItem[];
  achievements: AchievementItem[];
  skills: SkillItem[];
}

export interface Answer {
  text: string;
  /** Titles of projects and certificates, or names of page sections. */
  sources: string[];
}

const STOP_WORDS = new Set(
  `a about an and any anything are as at be been build built can could did do does ever experience experienced
  familiar for from good has have he her him his how i in into is it know known knows made make many me mahim
  mahims much my of on or rianto she show some tell that the their them there these they thing things this to
  use used uses using was were what when where which who why will with work worked working works would you your`.split(
    /\s+/
  )
);

const TOPICS: { words: RegExp; answer: (data: PortfolioData) => Answer }[] = [
  {
    words: /\b(contact|e-?mail|phone|hire|hiring|reach|available|availability|internships?|job|salary)\b/,
    answer: () => ({
      text: 'Mahim is open to opportunities. The best way to get in touch is the contact form on this page.',
      sources: ['Contact'],
    }),
  },
  {
    words: /\b(stud(y|ies|ying|ied|ent)|education|university|college|school|degree|cgpa|gpa|aust|graduat\w*)\b/,
    answer: () => ({
      text: 'Mahim is studying for a BSc in Computer Science and Engineering at Ahsanullah University of Science and Technology (AUST), started in 2023.',
      sources: ['Education'],
    }),
  },
  {
    words: /\b(awards?|won|wins?|prizes?|achievements?|hackathons?|competitions?|contests?|runner|rank\w*)\b/,
    answer: ({ achievements }) => ({
      text: `The portfolio lists ${achievements.length} awards and placements, including ${joinNames(
        achievements.slice(0, 3).map((item) => `${item.place} in ${item.category} at ${item.event}`)
      )}.`,
      sources: ['Achievements'],
    }),
  },
  {
    words: /\b(certificat\w*|certified|courses?)\b/,
    answer: ({ certificates }) => ({
      text: `The portfolio has ${certificates.length} certificates. These are some of them.`,
      sources: [...certificates.slice(0, 3).map((item) => item.title), 'Certificates'],
    }),
  },
  {
    words: /\b(skills?|technolog\w*|stack|languages?|frameworks?|databases?|tools?)\b/,
    answer: ({ skills }) => ({
      text: `The skills listed here are ${joinNames(skills.map((item) => item.name))}.`,
      sources: ['Skills'],
    }),
  },
  {
    words: /\b(projects?|portfolio|apps?|websites?)\b/,
    answer: ({ projects }) => ({
      text: `There are ${projects.length} projects here. Good ones to start with are ${joinNames(
        projects.slice(0, 3).map((item) => item.title)
      )}.`,
      sources: [...projects.slice(0, 3).map((item) => item.title), 'Projects'],
    }),
  },
];

function joinNames(names: string[]): string {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** "Next.js 15" becomes ["nextjs", "15"], so that "Next", "NextJS" and "next.js" all find it. */
const toWords = (text: string): string[] =>
  text.toLowerCase().replace(/['’]s\b/g, '').replace(/\./g, '').split(/[^a-z0-9+#]+/).filter(Boolean);

/** The same name, allowing for endings people leave out: React(JS), Postgres(QL). "Java" is not "JavaScript". */
const isSameName = (a: string, b: string): boolean => {
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return long.startsWith(short) && /^(js|ql|\d*)$/.test(long.slice(short.length));
};

const firstSentence = (text: string) => text.trim().match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] ?? text.trim();

/** Answers straight from the portfolio's own data, without AI. Used when the AI cannot be reached. */
export function searchPortfolio(question: string, data: PortfolioData): Answer {
  const lower = question.toLowerCase();
  const words = toWords(question).filter((word) => !STOP_WORDS.has(word));

  const squash = (text: string) => toWords(text).join('');
  const named = data.projects.find((project) => squash(question).includes(squash(project.title)));
  if (named) {
    return { text: `${named.title}: ${named.subtitle}. ${firstSentence(named.description)}`, sources: [named.title] };
  }

  for (const word of words) {
    const has = (name: string) => toWords(name).some((part) => isSameName(part, word));
    const users = data.projects.filter((project) => project.tags.some(has));
    const skill = data.skills.find((item) => has(item.name));
    if (users.length === 0 && !skill) continue;
    const tag = users[0]?.tags.find(has);
    const name = skill?.name ?? (tag && toWords(tag).length === 1 ? tag : word[0].toUpperCase() + word.slice(1));
    if (users.length === 0) {
      return { text: `${name} is one of the skills listed here, but no project names it.`, sources: ['Skills'] };
    }
    const titles = users.map((project) => project.title);
    return {
      text: `Yes. ${name} is part of ${titles.length === 1 ? 'one project' : `${titles.length} projects`} here: ${joinNames(titles)}.`,
      sources: titles.slice(0, 4),
    };
  }

  const topic = TOPICS.find(({ words: pattern }) => pattern.test(lower));
  if (topic) return topic.answer(data);

  const found = data.projects
    .map((project) => {
      const text = new Set(toWords(`${project.title} ${project.subtitle} ${project.description} ${project.role}`));
      return { title: project.title, score: words.filter((word) => text.has(word)).length };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((entry) => entry.title);
  if (found.length > 0) {
    return { text: `These projects mention it: ${joinNames(found)}.`, sources: found };
  }

  return {
    text: 'I could not find that in the portfolio. Try asking about a project, a skill or an award, or use the contact form.',
    sources: ['Contact'],
  };
}
