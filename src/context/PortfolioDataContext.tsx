import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import ScrollTrigger from 'gsap/ScrollTrigger';
import {
  FALLBACK_ACHIEVEMENTS,
  FALLBACK_CERTIFICATES,
  FALLBACK_PROJECTS,
  FALLBACK_SKILLS,
  getCertificateDate,
} from '../data/fallbackData';
import { DEMO_PROJECT } from '../data/demoProject';
import { fetchAllPortfolioData } from '../lib/portfolioApi';
import { toProjectSlug } from '../lib/projectSlug';
import { isSupabaseConfigured } from '../lib/supabase';
import type {
  AchievementItem,
  CertificateItem,
  PortfolioDbCounts,
  ProjectItem,
  SkillItem,
} from '../types/portfolio';

/** Projects in the code, and a sample with a handnote while developing. */
const CODE_PROJECTS: ProjectItem[] = import.meta.env.DEV ? [...FALLBACK_PROJECTS, DEMO_PROJECT] : FALLBACK_PROJECTS;

interface PortfolioDataContextValue {
  achievements: AchievementItem[];
  projects: ProjectItem[];
  certificates: CertificateItem[];
  skills: SkillItem[];
  dbCounts: PortfolioDbCounts;
  isLive: boolean;
  isLoading: boolean;
  refresh: () => Promise<void>;
}

const EMPTY_COUNTS: PortfolioDbCounts = {
  achievements: 0,
  projects: 0,
  certificates: 0,
  skills: 0,
};

const achievementKey = (item: Pick<AchievementItem, 'event' | 'category'>) =>
  `${item.event.trim().toLowerCase().replace(/\s+/g, ' ')}::${item.category.trim().toLowerCase().replace(/\s+/g, ' ')}`;

const mergeAchievements = (live: AchievementItem[], fallback: AchievementItem[]): AchievementItem[] => {
  if (live.length === 0) return fallback;
  const seen = new Set(live.map(achievementKey));
  const missing = fallback.filter((item) => !seen.has(achievementKey(item)));
  return missing.length > 0 ? [...live, ...missing] : live;
};

const mergeProjects = (live: ProjectItem[], fallback: ProjectItem[]): ProjectItem[] => {
  if (live.length === 0) return fallback;
  const seen = new Set(live.map((item) => toProjectSlug(item.title)));
  const missing = fallback.filter((item) => !seen.has(toProjectSlug(item.title)));
  return missing.length > 0 ? [...live, ...missing] : live;
};

const normalizeCertValue = (value?: string) => value?.trim().toLowerCase().replace(/\s+/g, ' ') ?? '';

const mergeCertificates = (live: CertificateItem[], fallback: CertificateItem[]): CertificateItem[] => {
  const base = live.length === 0 ? fallback : (() => {
    const seenImages = new Set(live.map((item) => normalizeCertValue(item.image)).filter(Boolean));
    const seenTitles = new Set(live.map((item) => normalizeCertValue(item.title)).filter(Boolean));
    const missing = fallback.filter((item) => {
      const imageKey = normalizeCertValue(item.image);
      const titleKey = normalizeCertValue(item.title);
      if (imageKey && seenImages.has(imageKey)) return false;
      if (titleKey && seenTitles.has(titleKey)) return false;
      return true;
    });
    return missing.length > 0 ? [...live, ...missing] : live;
  })();
  return base.map((item) => ({ ...item, date: getCertificateDate(item) }));
};

const PortfolioDataContext = createContext<PortfolioDataContextValue>({
  achievements: FALLBACK_ACHIEVEMENTS,
  projects: CODE_PROJECTS,
  certificates: FALLBACK_CERTIFICATES,
  skills: FALLBACK_SKILLS,
  dbCounts: EMPTY_COUNTS,
  isLive: false,
  isLoading: false,
  refresh: async () => {},
});

export const PortfolioDataProvider = ({ children }: { children: ReactNode }) => {
  const [achievements, setAchievements] = useState<AchievementItem[]>(FALLBACK_ACHIEVEMENTS);
  const [projects, setProjects] = useState<ProjectItem[]>(CODE_PROJECTS);
  const [certificates, setCertificates] = useState<CertificateItem[]>(FALLBACK_CERTIFICATES);
  const [skills, setSkills] = useState<SkillItem[]>(FALLBACK_SKILLS);
  const [dbCounts, setDbCounts] = useState<PortfolioDbCounts>(EMPTY_COUNTS);
  const [isLive, setIsLive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setIsLoading(true);
    try {
      const live = await fetchAllPortfolioData();
      setDbCounts(live.dbCounts);

      // Keep fallback data for any table not yet seeded in Supabase
      setAchievements(mergeAchievements(live.achievements, FALLBACK_ACHIEVEMENTS));
      setProjects(mergeProjects(live.projects, CODE_PROJECTS));
      setCertificates(mergeCertificates(live.certificates, FALLBACK_CERTIFICATES));
      setSkills(live.skills.length > 0 ? live.skills : FALLBACK_SKILLS);

      const hasAnyLive =
        live.dbCounts.achievements > 0 ||
        live.dbCounts.projects > 0 ||
        live.dbCounts.certificates > 0 ||
        live.dbCounts.skills > 0;
      setIsLive(hasAnyLive);

      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    } catch (err) {
      if (import.meta.env.DEV) {
        console.warn('Supabase portfolio fetch failed; keeping fallback data:', err);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;

    fetchAllPortfolioData()
      .then((live) => {
        if (!active) return;
        setDbCounts(live.dbCounts);
        setAchievements(mergeAchievements(live.achievements, FALLBACK_ACHIEVEMENTS));
        setProjects(mergeProjects(live.projects, CODE_PROJECTS));
        setCertificates(mergeCertificates(live.certificates, FALLBACK_CERTIFICATES));
        setSkills(live.skills.length > 0 ? live.skills : FALLBACK_SKILLS);

        const hasAnyLive =
          live.dbCounts.achievements > 0 ||
          live.dbCounts.projects > 0 ||
          live.dbCounts.certificates > 0 ||
          live.dbCounts.skills > 0;
        setIsLive(hasAnyLive);

        requestAnimationFrame(() => {
          ScrollTrigger.refresh();
        });
      })
      .catch((err) => {
        if (import.meta.env.DEV) {
          console.warn('Supabase initial fetch failed; using fallback data:', err);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <PortfolioDataContext.Provider
      value={{
        achievements,
        projects,
        certificates,
        skills,
        dbCounts,
        isLive,
        isLoading,
        refresh,
      }}
    >
      {children}
    </PortfolioDataContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const usePortfolioData = () => useContext(PortfolioDataContext);
