import {
  FALLBACK_ACHIEVEMENTS,
  FALLBACK_CERTIFICATES,
  FALLBACK_PROJECTS,
  FALLBACK_SKILLS,
} from '../data/fallbackData';
import type {
  AchievementIcon,
  AchievementItem,
  AgentProposal,
  CertificateItem,
  CertificatePreviewTags,
  PortfolioDbCounts,
  PortfolioEntity,
  ProjectItem,
  SkillCategory,
  SkillItem,
} from '../types/portfolio';
import { supabase } from './supabase';

const TABLE_BY_ENTITY: Record<PortfolioEntity, string> = {
  achievement: 'achievements',
  certificate: 'certificates',
  project: 'projects',
  skill: 'skills',
};

// ─── Row Mappers (DB snake_case <-> TS camelCase) ─────────────────────────────
function mapAchievementRow(row: Record<string, unknown>): AchievementItem {
  return {
    id: String(row.id),
    place: String(row.place ?? ''),
    category: String(row.category ?? ''),
    event: String(row.event ?? ''),
    scope: String(row.scope ?? ''),
    date: row.date ? String(row.date) : undefined,
    accent: String(row.accent ?? '#3b82f6'),
    icon: (row.icon as AchievementIcon) || 'star',
    sort_order: typeof row.sort_order === 'number' ? row.sort_order : 0,
  };
}

function mapProjectRow(row: Record<string, unknown>): ProjectItem {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    subtitle: String(row.subtitle ?? ''),
    description: String(row.description ?? ''),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    role: String(row.role ?? ''),
    github: row.github ? String(row.github) : null,
    live: row.live ? String(row.live) : null,
    inDevelopment: Boolean(row.in_development),
    featured: Boolean(row.featured),
    accent: String(row.accent ?? '#3b82f6'),
    sort_order: typeof row.sort_order === 'number' ? row.sort_order : 0,
  };
}

function mapCertificateRow(row: Record<string, unknown>): CertificateItem {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    issuer: String(row.issuer ?? ''),
    date: String(row.date ?? ''),
    description: String(row.description ?? ''),
    image: row.image ? String(row.image) : undefined,
    credentialId: row.credential_id ? String(row.credential_id) : undefined,
    link: row.link ? String(row.link) : undefined,
    accent: row.accent ? String(row.accent) : '#3b82f6',
    featured: Boolean(row.featured),
    previewTags: (row.preview_tags as CertificatePreviewTags | undefined) ?? undefined,
    sort_order: typeof row.sort_order === 'number' ? row.sort_order : 0,
  };
}

function mapSkillRow(row: Record<string, unknown>): SkillItem {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    category: (row.category as SkillCategory) || 'tools',
    iconUrl: row.icon_url ? String(row.icon_url) : undefined,
    sort_order: typeof row.sort_order === 'number' ? row.sort_order : 0,
  };
}

function toDbPayload(
  entity: PortfolioEntity,
  payload: Record<string, unknown>,
  forInsert = false
): Record<string, unknown> {
  if (entity === 'achievement') {
    const out: Record<string, unknown> = {};
    if (forInsert || payload.place !== undefined) out.place = String(payload.place ?? '').trim();
    if (forInsert || payload.category !== undefined) out.category = String(payload.category ?? '').trim();
    if (forInsert || payload.event !== undefined) out.event = String(payload.event ?? '').trim();
    if (forInsert || payload.scope !== undefined) out.scope = String(payload.scope ?? '').trim();
    if (forInsert || payload.accent !== undefined) out.accent = String(payload.accent || '#3b82f6').trim();
    if (forInsert || payload.icon !== undefined) out.icon = payload.icon ?? 'star';
    if (forInsert || typeof payload.sort_order === 'number') {
      out.sort_order = typeof payload.sort_order === 'number' ? payload.sort_order : 0;
    }
    return out;
  }

  if (entity === 'project') {
    const out: Record<string, unknown> = {};
    if (forInsert || payload.title !== undefined) out.title = String(payload.title ?? '').trim();
    if (forInsert || payload.subtitle !== undefined) out.subtitle = String(payload.subtitle ?? '').trim();
    if (forInsert || payload.description !== undefined) out.description = String(payload.description ?? '').trim();
    if (forInsert || payload.tags !== undefined) {
      out.tags = Array.isArray(payload.tags)
        ? payload.tags.map((t) => String(t).trim()).filter(Boolean)
        : payload.tags
          ? String(payload.tags)
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          : [];
    }
    if (forInsert || payload.role !== undefined) out.role = String(payload.role ?? '').trim();
    if (forInsert || payload.github !== undefined) out.github = payload.github ? String(payload.github).trim() : null;
    if (forInsert || payload.live !== undefined) out.live = payload.live ? String(payload.live).trim() : null;
    if (forInsert || payload.inDevelopment !== undefined) out.in_development = Boolean(payload.inDevelopment);
    if (forInsert || payload.featured !== undefined) out.featured = Boolean(payload.featured);
    if (forInsert || payload.accent !== undefined) out.accent = String(payload.accent || '#3b82f6').trim();
    if (forInsert || typeof payload.sort_order === 'number') {
      out.sort_order = typeof payload.sort_order === 'number' ? payload.sort_order : 0;
    }
    return out;
  }

  if (entity === 'certificate') {
    const out: Record<string, unknown> = {};
    if (forInsert || payload.title !== undefined) out.title = String(payload.title ?? '').trim();
    if (forInsert || payload.issuer !== undefined) out.issuer = String(payload.issuer ?? '').trim();
    if (forInsert || payload.date !== undefined) out.date = String(payload.date ?? '').trim();
    if (forInsert || payload.description !== undefined) out.description = String(payload.description ?? '').trim();
    if (forInsert || payload.image !== undefined) out.image = payload.image ? String(payload.image).trim() : null;
    if (forInsert || payload.credentialId !== undefined) {
      out.credential_id = payload.credentialId ? String(payload.credentialId).trim() : null;
    }
    if (forInsert || payload.link !== undefined) out.link = payload.link ? String(payload.link).trim() : null;
    if (forInsert || payload.accent !== undefined) out.accent = String(payload.accent || '#3b82f6').trim();
    if (forInsert || payload.featured !== undefined) out.featured = Boolean(payload.featured);
    if (forInsert || payload.previewTags !== undefined) out.preview_tags = payload.previewTags ?? null;
    if (forInsert || typeof payload.sort_order === 'number') {
      out.sort_order = typeof payload.sort_order === 'number' ? payload.sort_order : 0;
    }
    return out;
  }

  // skill
  const out: Record<string, unknown> = {};
  if (forInsert || payload.name !== undefined) out.name = String(payload.name ?? '').trim();
  if (forInsert || payload.category !== undefined) out.category = payload.category ?? 'tools';
  if (forInsert || payload.iconUrl !== undefined) out.icon_url = payload.iconUrl ? String(payload.iconUrl).trim() : null;
  if (forInsert || typeof payload.sort_order === 'number') {
    out.sort_order = typeof payload.sort_order === 'number' ? payload.sort_order : 0;
  }
  return out;
}

// ─── Public Read ──────────────────────────────────────────────────────────────
export async function fetchAllPortfolioData(): Promise<{
  achievements: AchievementItem[];
  projects: ProjectItem[];
  certificates: CertificateItem[];
  skills: SkillItem[];
  dbCounts: PortfolioDbCounts;
}> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const [achRes, projRes, certRes, skillRes] = await Promise.all([
    supabase.from('achievements').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
    supabase.from('projects').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
    supabase.from('certificates').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
    supabase.from('skills').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
  ]);

  if (achRes.error) throw new Error(achRes.error.message);
  if (projRes.error) throw new Error(projRes.error.message);
  if (certRes.error) throw new Error(certRes.error.message);
  if (skillRes.error) throw new Error(skillRes.error.message);

  const achievements = (achRes.data ?? []).map(mapAchievementRow);
  const projects = (projRes.data ?? []).map(mapProjectRow);
  const certificates = (certRes.data ?? []).map(mapCertificateRow);
  const skills = (skillRes.data ?? []).map(mapSkillRow);

  return {
    achievements,
    projects,
    certificates,
    skills,
    dbCounts: {
      achievements: achievements.length,
      projects: projects.length,
      certificates: certificates.length,
      skills: skills.length,
    },
  };
}

// ─── Admin Write Operations ───────────────────────────────────────────────────
export async function createPortfolioItem(
  entity: PortfolioEntity,
  payload: Record<string, unknown>
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const table = TABLE_BY_ENTITY[entity];
  const dbRow = toDbPayload(entity, payload, true);
  const { error } = await supabase.from(table).insert(dbRow);
  if (error) throw new Error(error.message);
}

export async function updatePortfolioItem(
  entity: PortfolioEntity,
  id: string,
  payload: Record<string, unknown>
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const table = TABLE_BY_ENTITY[entity];
  const dbRow = toDbPayload(entity, payload);
  const { error } = await supabase.from(table).update(dbRow).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deletePortfolioItem(entity: PortfolioEntity, id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const table = TABLE_BY_ENTITY[entity];
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function swapSortOrder(
  entity: PortfolioEntity,
  itemA: { id: string; sort_order: number },
  itemB: { id: string; sort_order: number }
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const table = TABLE_BY_ENTITY[entity];
  const orderA = itemA.sort_order === itemB.sort_order ? 0 : itemA.sort_order;
  const orderB = itemA.sort_order === itemB.sort_order ? 1 : itemB.sort_order;

  const [resA, resB] = await Promise.all([
    supabase.from(table).update({ sort_order: orderB }).eq('id', itemA.id),
    supabase.from(table).update({ sort_order: orderA }).eq('id', itemB.id),
  ]);
  if (resA.error) throw new Error(resA.error.message);
  if (resB.error) throw new Error(resB.error.message);
}

export async function uploadPortfolioAsset(file: File): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `certificates/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from('portfolio-assets')
    .upload(filePath, file, { upsert: false, contentType: file.type || undefined });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from('portfolio-assets').getPublicUrl(filePath);
  return data.publicUrl;
}

export async function seedInitialPortfolioData(): Promise<PortfolioDbCounts> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const current = await fetchAllPortfolioData();

  if (current.dbCounts.achievements === 0) {
    const rows = FALLBACK_ACHIEVEMENTS.map((a, idx) =>
      toDbPayload('achievement', { ...a, sort_order: a.sort_order ?? idx }, true)
    );
    const { error } = await supabase.from('achievements').insert(rows);
    if (error) throw new Error(`Seeding achievements failed: ${error.message}`);
  }

  if (current.dbCounts.projects === 0) {
    const rows = FALLBACK_PROJECTS.map((p, idx) =>
      toDbPayload('project', { ...p, sort_order: p.sort_order ?? idx }, true)
    );
    const { error } = await supabase.from('projects').insert(rows);
    if (error) throw new Error(`Seeding projects failed: ${error.message}`);
  }

  if (current.dbCounts.certificates === 0) {
    const rows = FALLBACK_CERTIFICATES.map((c, idx) =>
      toDbPayload('certificate', { ...c, sort_order: c.sort_order ?? idx }, true)
    );
    const { error } = await supabase.from('certificates').insert(rows);
    if (error) throw new Error(`Seeding certificates failed: ${error.message}`);
  }

  if (current.dbCounts.skills === 0) {
    const rows = FALLBACK_SKILLS.map((s, idx) =>
      toDbPayload('skill', { ...s, sort_order: s.sort_order ?? idx }, true)
    );
    const { error } = await supabase.from('skills').insert(rows);
    if (error) throw new Error(`Seeding skills failed: ${error.message}`);
  }

  const after = await fetchAllPortfolioData();
  return after.dbCounts;
}

export async function invokePortfolioAgent(params: {
  prompt: string;
  entityHint?: 'auto' | PortfolioEntity;
  fileBase64?: string;
  fileMimeType?: string;
  existingContext: {
    existingProjectAccents: string[];
    achievements: Array<{ id: string; label: string }>;
    certificates: Array<{ id: string; label: string }>;
    projects: Array<{ id: string; label: string }>;
    skills: Array<{ id: string; label: string }>;
  };
}): Promise<AgentProposal> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error('Your admin session has expired. Please sign out and sign in again.');
  }

  const { data, error } = await supabase.functions.invoke('portfolio-agent', {
    body: params,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
  });

  if (error) {
    let detailedMessage = error.message || 'Failed to invoke portfolio-agent Edge Function.';
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.clone === 'function') {
      try {
        const status = ctx.status;
        const bodyText = await ctx.clone().text();
        if (bodyText) {
          try {
            const parsed = JSON.parse(bodyText) as {
              error?: string;
              message?: string;
              msg?: string;
            };
            const serverMsg = parsed.error || parsed.message || parsed.msg;
            if (serverMsg) {
              detailedMessage = status ? `HTTP ${status}: ${serverMsg}` : serverMsg;
            }
          } catch {
            detailedMessage = status ? `HTTP ${status}: ${bodyText}` : bodyText;
          }
        }
      } catch {
        // Fall back to default error.message
      }
    }
    throw new Error(detailedMessage);
  }
  if (data?.error) {
    throw new Error(String(data.error));
  }
  if (!data?.proposal) {
    throw new Error('Agent returned no proposal.');
  }

  return data.proposal as AgentProposal;
}
