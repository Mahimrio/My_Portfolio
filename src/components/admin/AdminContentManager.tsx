import { useState, type ChangeEvent, type FormEvent } from 'react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { pickRandomAccent } from '../../lib/colorUtils';
import {
  createPortfolioItem,
  deletePortfolioItem,
  swapSortOrder,
  updatePortfolioItem,
  uploadPortfolioAsset,
} from '../../lib/portfolioApi';
import type {
  AchievementIcon,
  PortfolioEntity,
  SkillCategory,
} from '../../types/portfolio';

const EMPTY_FORM_BY_ENTITY: Record<PortfolioEntity, Record<string, unknown>> = {
  achievement: {
    place: '',
    category: '',
    event: '',
    scope: 'Nationals',
    accent: '#3b82f6',
    icon: 'trophy',
  },
  certificate: {
    title: '',
    issuer: '',
    date: String(new Date().getFullYear()),
    description: '',
    image: '',
    credentialId: '',
    link: '',
    accent: '#3b82f6',
    featured: false,
  },
  project: {
    title: '',
    subtitle: '',
    description: '',
    tags: [],
    role: 'Full-Stack Developer',
    github: '',
    live: '',
    inDevelopment: false,
    featured: false,
    accent: '#14b8a6',
  },
  skill: {
    name: '',
    category: 'tools',
    iconUrl: '',
  },
};

const AdminContentManager = () => {
  const { achievements, certificates, projects, skills, dbCounts, refresh } = usePortfolioData();

  const [activeEntity, setActiveEntity] = useState<PortfolioEntity>('achievement');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formState, setFormState] = useState<Record<string, unknown>>({});
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const itemsByEntity = {
    achievement: achievements,
    certificate: certificates,
    project: projects,
    skill: skills,
  };

  const countByEntity: Record<PortfolioEntity, number> = {
    achievement: dbCounts.achievements,
    certificate: dbCounts.certificates,
    project: dbCounts.projects,
    skill: dbCounts.skills,
  };

  const currentItems = itemsByEntity[activeEntity];
  const isTableSeeded = countByEntity[activeEntity] > 0;

  const openCreate = () => {
    setError(null);
    setStatusMsg(null);
    setEditingId(null);
    setIsCreating(true);
    setUploadFile(null);
    const initial = { ...EMPTY_FORM_BY_ENTITY[activeEntity] };
    if (activeEntity === 'project') {
      initial.accent = pickRandomAccent(projects.map((p) => p.accent));
    }
    setFormState(initial);
  };

  const openEdit = (item: Record<string, unknown>) => {
    setError(null);
    setStatusMsg(null);
    setIsCreating(false);
    setEditingId(String(item.id));
    setUploadFile(null);
    setFormState({ ...item });
  };

  const closeEditor = () => {
    setEditingId(null);
    setIsCreating(false);
    setUploadFile(null);
    setFormState({});
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setSaving(true);

    try {
      const payload = { ...formState };
      if (uploadFile && activeEntity === 'certificate') {
        const publicUrl = await uploadPortfolioAsset(uploadFile);
        if (uploadFile.type.startsWith('image/')) {
          payload.image = publicUrl;
        }
        if (!payload.link) {
          payload.link = publicUrl;
        }
      }

      if (isCreating) {
        payload.sort_order = countByEntity[activeEntity];
        await createPortfolioItem(activeEntity, payload);
        setStatusMsg(`Created new ${activeEntity}.`);
      } else if (editingId) {
        await updatePortfolioItem(activeEntity, editingId, payload);
        setStatusMsg(`Updated ${activeEntity}.`);
      }

      await refresh();
      closeEditor();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setStatusMsg(null);
    setBusyId(id);
    try {
      await deletePortfolioItem(activeEntity, id);
      setConfirmDeleteId(null);
      await refresh();
      setStatusMsg(`Deleted ${activeEntity}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= currentItems.length) return;
    const itemA = currentItems[index];
    const itemB = currentItems[targetIdx];
    if (!itemA.id || !itemB.id) return;

    setError(null);
    setBusyId(itemA.id);
    try {
      await swapSortOrder(
        activeEntity,
        { id: itemA.id, sort_order: itemA.sort_order ?? index },
        { id: itemB.id, sort_order: itemB.sort_order ?? targetIdx }
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reorder failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (id: string, currentFeatured: boolean) => {
    setError(null);
    setBusyId(id);
    try {
      await updatePortfolioItem(activeEntity, id, { featured: !currentFeatured });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle featured status.');
    } finally {
      setBusyId(null);
    }
  };

  const onCertFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    if (f) setUploadFile(f);
    e.target.value = '';
  };

  return (
    <div className="admin-panel">
      <div className="admin-manager-top">
        <div className="admin-chip-row">
          {(['achievement', 'certificate', 'project', 'skill'] as const).map((ent) => (
            <button
              key={ent}
              type="button"
              className={`admin-chip ${activeEntity === ent ? 'is-active' : ''}`}
              onClick={() => {
                setActiveEntity(ent);
                closeEditor();
                setConfirmDeleteId(null);
              }}
            >
              {ent.charAt(0).toUpperCase() + ent.slice(1)}s ({countByEntity[ent]})
            </button>
          ))}
        </div>

        <button type="button" className="admin-btn admin-btn--primary" onClick={openCreate}>
          + Add {activeEntity}
        </button>
      </div>

      {!isTableSeeded && (
        <div className="admin-alert admin-alert--warn">
          This table is currently empty in Supabase (the site is showing static fallback items).
          Click <strong>Seed Initial Data to Supabase</strong> above to migrate existing items so you
          can edit, reorder, or delete them here.
        </div>
      )}

      {error && <div className="admin-alert admin-alert--error">{error}</div>}
      {statusMsg && <div className="admin-alert admin-alert--success">{statusMsg}</div>}

      {/* Inline Add/Edit Form */}
      {(isCreating || editingId) && (
        <form onSubmit={handleSave} className="admin-inline-editor">
          <h3>{isCreating ? `Add ${activeEntity}` : `Edit ${activeEntity}`}</h3>
          <div className="admin-editor-grid">
            {activeEntity === 'achievement' && (
              <>
                <label className="admin-field">
                  <span>Place *</span>
                  <input
                    required
                    value={String(formState.place ?? '')}
                    onChange={(e) => setFormState({ ...formState, place: e.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Category *</span>
                  <input
                    required
                    value={String(formState.category ?? '')}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                  />
                </label>
                <label className="admin-field admin-field--full">
                  <span>Event *</span>
                  <input
                    required
                    value={String(formState.event ?? '')}
                    onChange={(e) => setFormState({ ...formState, event: e.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Scope *</span>
                  <input
                    required
                    value={String(formState.scope ?? '')}
                    onChange={(e) => setFormState({ ...formState, scope: e.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Icon</span>
                  <select
                    value={String(formState.icon ?? 'star')}
                    onChange={(e) =>
                      setFormState({ ...formState, icon: e.target.value as AchievementIcon })
                    }
                  >
                    <option value="trophy">Trophy</option>
                    <option value="medal">Medal</option>
                    <option value="star">Star</option>
                  </select>
                </label>
                <label className="admin-field">
                  <span>Accent</span>
                  <div className="admin-color-row">
                    <input
                      type="color"
                      value={String(formState.accent || '#3b82f6')}
                      onChange={(e) => setFormState({ ...formState, accent: e.target.value })}
                    />
                    <input
                      value={String(formState.accent || '#3b82f6')}
                      onChange={(e) => setFormState({ ...formState, accent: e.target.value })}
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn--ghost admin-color-random-btn"
                      onClick={() =>
                        setFormState({
                          ...formState,
                          accent: pickRandomAccent([String(formState.accent || '')]),
                        })
                      }
                      title="Randomize accent color"
                    >
                      Randomize
                    </button>
                  </div>
                </label>
              </>
            )}

            {activeEntity === 'certificate' && (
              <>
                <label className="admin-field admin-field--full">
                  <span>Title *</span>
                  <input
                    required
                    value={String(formState.title ?? '')}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Issuer *</span>
                  <input
                    required
                    value={String(formState.issuer ?? '')}
                    onChange={(e) => setFormState({ ...formState, issuer: e.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Date *</span>
                  <input
                    required
                    value={String(formState.date ?? '')}
                    onChange={(e) => setFormState({ ...formState, date: e.target.value })}
                  />
                </label>
                <label className="admin-field admin-field--full">
                  <span>Description *</span>
                  <textarea
                    required
                    rows={3}
                    value={String(formState.description ?? '')}
                    onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Image Path or URL</span>
                  <input
                    value={String(formState.image ?? '')}
                    onChange={(e) => setFormState({ ...formState, image: e.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Certificate Link / PDF URL</span>
                  <input
                    value={String(formState.link ?? '')}
                    onChange={(e) => setFormState({ ...formState, link: e.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Upload Image or PDF to Storage</span>
                  <input type="file" accept="image/*,application/pdf" onChange={onCertFileChange} />
                  {uploadFile && <small className="admin-muted">Selected: {uploadFile.name}</small>}
                </label>
                <label className="admin-field">
                  <span>Accent</span>
                  <div className="admin-color-row">
                    <input
                      type="color"
                      value={String(formState.accent || '#3b82f6')}
                      onChange={(e) => setFormState({ ...formState, accent: e.target.value })}
                    />
                    <input
                      value={String(formState.accent || '#3b82f6')}
                      onChange={(e) => setFormState({ ...formState, accent: e.target.value })}
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn--ghost admin-color-random-btn"
                      onClick={() =>
                        setFormState({
                          ...formState,
                          accent: pickRandomAccent([String(formState.accent || '')]),
                        })
                      }
                      title="Randomize accent color"
                    >
                      Randomize
                    </button>
                  </div>
                </label>
                <label className="admin-checkbox">
                  <input
                    type="checkbox"
                    checked={Boolean(formState.featured)}
                    onChange={(e) => setFormState({ ...formState, featured: e.target.checked })}
                  />
                  <span>Featured Certificate</span>
                </label>
              </>
            )}

            {activeEntity === 'project' && (
              <>
                <label className="admin-field">
                  <span>Title *</span>
                  <input
                    required
                    value={String(formState.title ?? '')}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Role *</span>
                  <input
                    required
                    value={String(formState.role ?? '')}
                    onChange={(e) => setFormState({ ...formState, role: e.target.value })}
                  />
                </label>
                <label className="admin-field admin-field--full">
                  <span>Subtitle *</span>
                  <input
                    required
                    value={String(formState.subtitle ?? '')}
                    onChange={(e) => setFormState({ ...formState, subtitle: e.target.value })}
                  />
                </label>
                <label className="admin-field admin-field--full">
                  <span>Description *</span>
                  <textarea
                    required
                    rows={4}
                    value={String(formState.description ?? '')}
                    onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  />
                </label>
                <label className="admin-field admin-field--full">
                  <span>Tags (comma separated)</span>
                  <input
                    value={
                      Array.isArray(formState.tags)
                        ? formState.tags.join(', ')
                        : String(formState.tags ?? '')
                    }
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        tags: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </label>
                <label className="admin-field">
                  <span>GitHub URL</span>
                  <input
                    value={String(formState.github ?? '')}
                    onChange={(e) => setFormState({ ...formState, github: e.target.value || null })}
                  />
                </label>
                <label className="admin-field">
                  <span>Live URL</span>
                  <input
                    value={String(formState.live ?? '')}
                    onChange={(e) => setFormState({ ...formState, live: e.target.value || null })}
                  />
                </label>
                <label className="admin-field">
                  <span>Unique Accent Hex *</span>
                  <div className="admin-color-row">
                    <input
                      type="color"
                      value={String(formState.accent || '#14b8a6')}
                      onChange={(e) => setFormState({ ...formState, accent: e.target.value })}
                    />
                    <input
                      required
                      value={String(formState.accent || '#14b8a6')}
                      onChange={(e) => setFormState({ ...formState, accent: e.target.value })}
                    />
                    <button
                      type="button"
                      className="admin-btn admin-btn--ghost admin-color-random-btn"
                      onClick={() =>
                        setFormState({
                          ...formState,
                          accent: pickRandomAccent([
                            ...projects.filter((p) => p.id !== editingId).map((p) => p.accent),
                            String(formState.accent || ''),
                          ]),
                        })
                      }
                      title="Pick a unique random accent color"
                    >
                      Randomize
                    </button>
                  </div>
                </label>
                <div className="admin-checkbox-group">
                  <label className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={Boolean(formState.featured)}
                      onChange={(e) => setFormState({ ...formState, featured: e.target.checked })}
                    />
                    <span>Featured</span>
                  </label>
                  <label className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={Boolean(formState.inDevelopment)}
                      onChange={(e) =>
                        setFormState({ ...formState, inDevelopment: e.target.checked })
                      }
                    />
                    <span>In Development</span>
                  </label>
                </div>
              </>
            )}

            {activeEntity === 'skill' && (
              <>
                <label className="admin-field">
                  <span>Skill Name *</span>
                  <input
                    required
                    value={String(formState.name ?? '')}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Category *</span>
                  <select
                    value={String(formState.category ?? 'tools')}
                    onChange={(e) =>
                      setFormState({ ...formState, category: e.target.value as SkillCategory })
                    }
                  >
                    <option value="languages">Languages</option>
                    <option value="frameworks">Frameworks</option>
                    <option value="databases">Databases</option>
                    <option value="tools">Tools</option>
                  </select>
                </label>
                <label className="admin-field admin-field--full">
                  <span>Icon URL (optional)</span>
                  <input
                    value={String(formState.iconUrl ?? '')}
                    onChange={(e) => setFormState({ ...formState, iconUrl: e.target.value })}
                  />
                </label>
              </>
            )}
          </div>

          <div className="admin-actions-row">
            <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--ghost"
              onClick={closeEditor}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Records List */}
      <div className="admin-records-list">
        {currentItems.map((item, idx) => {
          const rec = item as unknown as Record<string, unknown>;
          const id = item.id;
          const isFallbackOnly = !id;
          const title =
            activeEntity === 'achievement'
              ? `${String(rec.place)} — ${String(rec.category)}`
              : activeEntity === 'skill'
                ? String(rec.name)
                : String(rec.title);
          const subtitle =
            activeEntity === 'achievement'
              ? `${String(rec.event)} (${String(rec.scope)})`
              : activeEntity === 'skill'
                ? String(rec.category)
                : activeEntity === 'certificate'
                  ? `${String(rec.issuer)} · ${String(rec.date)}`
                  : String(rec.subtitle);

          return (
            <div key={id ?? `${title}-${idx}`} className="admin-record-row">
              <div className="admin-record-info">
                <div className="admin-record-title">
                  {typeof rec.accent === 'string' && (
                    <span
                      className="admin-accent-dot"
                      style={{ backgroundColor: rec.accent }}
                      aria-hidden="true"
                    />
                  )}
                  <strong>{title}</strong>
                  {Boolean(rec.featured) && <span className="admin-mini-tag">Featured</span>}
                  {Boolean(rec.inDevelopment) && (
                    <span className="admin-mini-tag">In Development</span>
                  )}
                  {isFallbackOnly && <span className="admin-mini-tag">Fallback</span>}
                </div>
                <span className="admin-record-sub">{subtitle}</span>
              </div>

              <div className="admin-record-actions">
                {!isFallbackOnly && (
                  <>
                    {(activeEntity === 'project' || activeEntity === 'certificate') && (
                      <button
                        type="button"
                        className="admin-btn admin-btn--ghost admin-btn--sm"
                        disabled={busyId === id}
                        onClick={() => handleToggleFeatured(id, Boolean(rec.featured))}
                      >
                        {rec.featured ? 'Unfeature' : 'Feature'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                      disabled={idx === 0 || busyId === id}
                      onClick={() => handleMove(idx, -1)}
                      aria-label="Move up"
                    >
                      &uarr;
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                      disabled={idx === currentItems.length - 1 || busyId === id}
                      onClick={() => handleMove(idx, 1)}
                      aria-label="Move down"
                    >
                      &darr;
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                      onClick={() => openEdit(rec)}
                    >
                      Edit
                    </button>
                    {confirmDeleteId === id ? (
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger admin-btn--sm"
                        disabled={busyId === id}
                        onClick={() => handleDelete(id)}
                      >
                        Confirm?
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="admin-btn admin-btn--ghost admin-btn--sm"
                        onClick={() => setConfirmDeleteId(id)}
                      >
                        Delete
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AdminContentManager;
