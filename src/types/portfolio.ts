export type AchievementIcon = 'trophy' | 'medal' | 'star';

export interface AchievementItem {
  id?: string;
  place: string;
  category: string;
  event: string;
  scope: string;
  date?: string;
  accent: string;
  icon: AchievementIcon;
  sort_order?: number;
}

export interface ProjectItem {
  id?: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  role: string;
  github: string | null;
  live: string | null;
  inDevelopment?: boolean;
  featured?: boolean;
  accent: string;
  sort_order?: number;
}

export interface CertificatePreviewTags {
  topLeft: string;
  topRight: string;
  heading: string;
  subtext: string;
  footerText: string;
}

export interface CertificateItem {
  id?: string;
  title: string;
  issuer: string;
  date: string;
  description: string;
  image?: string;
  credentialId?: string;
  link?: string;
  accent?: string;
  featured?: boolean;
  previewTags?: CertificatePreviewTags;
  sort_order?: number;
}

export type SkillCategory = 'languages' | 'frameworks' | 'databases' | 'tools';

export interface SkillItem {
  id?: string;
  name: string;
  category: SkillCategory;
  iconUrl?: string;
  sort_order?: number;
}

export type PortfolioEntity = 'achievement' | 'certificate' | 'project' | 'skill';

export type AgentAction = 'create' | 'update' | 'delete';

export interface AgentProposal {
  action: AgentAction;
  entity: PortfolioEntity;
  targetId?: string | null;
  summary: string;
  warnings: string[];
  payload: Record<string, unknown>;
}

export interface PortfolioDbCounts {
  achievements: number;
  projects: number;
  certificates: number;
  skills: number;
}
