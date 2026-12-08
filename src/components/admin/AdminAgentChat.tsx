import { useState, type ChangeEvent, type DragEvent } from 'react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { pickRandomAccent } from '../../lib/colorUtils';
import {
  createPortfolioItem,
  deletePortfolioItem,
  invokePortfolioAgent,
  updatePortfolioItem,
  uploadPortfolioAsset,
} from '../../lib/portfolioApi';
import type {
  AchievementIcon,
  AgentProposal,
  CertificatePreviewTags,
  PortfolioEntity,
  SkillCategory,
} from '../../types/portfolio';

const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB safe limit for Edge Function JSON payload

const EXAMPLE_PROMPTS: Array<{ label: string; entityHint: 'auto' | PortfolioEntity; prompt: string }> = [
  {
    label: 'Add Achievement',
    entityHint: 'achievement',
    prompt:
      'Add a new achievement: Champion in AI Hackathon at AUST Tech Fest 2026 (University scope), gold accent, trophy icon.',
  },
  {
    label: 'Add Certificate',
    entityHint: 'certificate',
    prompt:
      'Add a featured certificate from the attached image/PDF, extract title, issuer, date, and write a clean 2-sentence description.',
  },
  {
    label: 'Add Project',
    entityHint: 'project',
    prompt:
      'Add a new featured project named PulseGrid — Real-time Smart Campus Energy Analytics using Next.js 15, TypeScript, Supabase, and Gemini API. Role: Full-Stack Developer.',
  },
  {
    label: 'Add Skill',
    entityHint: 'skill',
    prompt: 'Add Docker to my tools skills.',
  },
];

interface ActivityEntry {
  id: string;
  time: string;
  message: string;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read attached file.'));
    reader.readAsDataURL(file);
  });
}

const AdminAgentChat = () => {
  const { achievements, certificates, projects, skills, dbCounts, refresh } = usePortfolioData();

  const [entityHint, setEntityHint] = useState<'auto' | PortfolioEntity>('auto');
  const [prompt, setPrompt] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [proposal, setProposal] = useState<AgentProposal | null>(null);
  const [activityLog, setActivityLog] = useState<ActivityEntry[]>([]);

  const handleAttachFile = (file: File | null) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setError('Attached file exceeds 4 MB. Please compress it or upload via Manage Content.');
      return;
    }
    setError(null);
    setAttachedFile(file);
    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setFilePreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } else {
      setFilePreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }
  };

  const clearAttachment = () => {
    setAttachedFile(null);
    setFilePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const onFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    handleAttachFile(file);
    e.target.value = '';
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleAttachFile(file);
  };

  const handleGenerate = async () => {
    if (!prompt.trim() && !attachedFile) {
      setError('Enter an instruction or attach a certificate image/PDF first.');
      return;
    }
    setError(null);
    setSuccess(null);
    setGenerating(true);

    try {
      let fileBase64: string | undefined;
      let fileMimeType: string | undefined;

      if (attachedFile) {
        fileBase64 = await fileToBase64(attachedFile);
        fileMimeType = attachedFile.type || 'application/octet-stream';
      }

      const generated = await invokePortfolioAgent({
        prompt: prompt.trim(),
        entityHint,
        fileBase64,
        fileMimeType,
        existingContext: {
          existingProjectAccents: projects.map((p) => p.accent),
          achievements: achievements
            .filter((a) => Boolean(a.id))
            .map((a) => ({ id: a.id!, label: `${a.place} — ${a.category} (${a.event})` })),
          certificates: certificates
            .filter((c) => Boolean(c.id))
            .map((c) => ({ id: c.id!, label: `${c.title} (${c.issuer})` })),
          projects: projects
            .filter((p) => Boolean(p.id))
            .map((p) => ({ id: p.id!, label: `${p.title} [${p.accent}]` })),
          skills: skills
            .filter((s) => Boolean(s.id))
            .map((s) => ({ id: s.id!, label: `${s.name} (${s.category})` })),
        },
      });

      setProposal(generated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate draft.');
    } finally {
      setGenerating(false);
    }
  };

  const updatePayloadField = (key: string, value: unknown) => {
    setProposal((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        payload: {
          ...prev.payload,
          [key]: value,
        },
      };
    });
  };

  const handlePublish = async () => {
    if (!proposal) return;
    setError(null);
    setSuccess(null);
    setPublishing(true);

    try {
      const payload = { ...proposal.payload };

      if (proposal.action === 'delete') {
        if (!proposal.targetId) {
          throw new Error('Cannot delete: no matching database record ID was found.');
        }
        await deletePortfolioItem(proposal.entity, proposal.targetId);
      } else {
        // Upload attached certificate image/PDF to Supabase Storage when publishing
        if (attachedFile && proposal.entity === 'certificate') {
          const uploadedUrl = await uploadPortfolioAsset(attachedFile);
          if (attachedFile.type.startsWith('image/')) {
            payload.image = uploadedUrl;
          }
          if (!payload.link) {
            payload.link = uploadedUrl;
          }
        }

        if (proposal.action === 'create') {
          const countMap: Record<PortfolioEntity, number> = {
            achievement: dbCounts.achievements,
            certificate: dbCounts.certificates,
            project: dbCounts.projects,
            skill: dbCounts.skills,
          };
          if (payload.sort_order === undefined) {
            payload.sort_order = countMap[proposal.entity];
          }
          await createPortfolioItem(proposal.entity, payload);
        } else if (proposal.action === 'update') {
          if (!proposal.targetId) {
            throw new Error('Cannot update: no matching database record ID was found.');
          }
          await updatePortfolioItem(proposal.entity, proposal.targetId, payload);
        }
      }

      await refresh();

      const label =
        String(payload.title || payload.place || payload.name || proposal.entity);
      const entry: ActivityEntry = {
        id: `${Date.now()}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        message: `${proposal.action.toUpperCase()} ${proposal.entity}: ${label}`,
      };
      setActivityLog((prev) => [entry, ...prev].slice(0, 8));

      setSuccess(`Published successfully: ${entry.message}`);
      setProposal(null);
      setPrompt('');
      clearAttachment();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish to Supabase.');
    } finally {
      setPublishing(false);
    }
  };

  const payload = proposal?.payload ?? {};
  const previewTags = (payload.previewTags as CertificatePreviewTags | undefined) ?? undefined;

  return (
    <div className="admin-agent-layout">
      {/* Left column: Prompt + File Upload */}
      <div className="admin-panel">
        <div className="admin-panel-header">
          <div>
            <h2>Gemini Portfolio Agent</h2>
            <p className="admin-muted">
              Describe what you want to add, update, or remove—or drop a certificate image/PDF for
              automatic extraction.
            </p>
          </div>
        </div>

        <div className="admin-chip-row" role="group" aria-label="Target section">
          {(['auto', 'achievement', 'certificate', 'project', 'skill'] as const).map((hint) => (
            <button
              key={hint}
              type="button"
              className={`admin-chip ${entityHint === hint ? 'is-active' : ''}`}
              onClick={() => setEntityHint(hint)}
            >
              {hint === 'auto' ? 'Auto-Detect' : hint.charAt(0).toUpperCase() + hint.slice(1)}
            </button>
          ))}
        </div>

        <label className="admin-field">
          <span>Instruction</span>
          <textarea
            rows={5}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='e.g. "Add an achievement: 1st Runners Up in AI Hackathon at AUST Tech Fest 2026 (University)" or drop a certificate image below...'
          />
        </label>

        <div className="admin-examples">
          <span className="admin-examples-label">Quick templates:</span>
          <div className="admin-examples-list">
            {EXAMPLE_PROMPTS.map((ex) => (
              <button
                key={ex.label}
                type="button"
                className="admin-example-btn"
                onClick={() => {
                  setEntityHint(ex.entityHint);
                  setPrompt(ex.prompt);
                }}
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`admin-dropzone ${isDragging ? 'is-dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
        >
          {attachedFile ? (
            <div className="admin-attachment">
              {filePreviewUrl && (
                <img src={filePreviewUrl} alt="Attached preview" className="admin-attachment-thumb" />
              )}
              <div className="admin-attachment-info">
                <strong>{attachedFile.name}</strong>
                <span>{(attachedFile.size / 1024).toFixed(1)} KB &middot; Uploads on Publish</span>
              </div>
              <button type="button" className="admin-btn admin-btn--ghost" onClick={clearAttachment}>
                Remove
              </button>
            </div>
          ) : (
            <label className="admin-dropzone-label">
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={onFileInputChange}
                hidden
              />
              <span>
                Drop a certificate image or PDF here, or <u>browse file</u> (max 4 MB)
              </span>
            </label>
          )}
        </div>

        {error && <div className="admin-alert admin-alert--error">{error}</div>}
        {success && <div className="admin-alert admin-alert--success">{success}</div>}

        <div className="admin-actions-row">
          <button
            type="button"
            className="admin-btn admin-btn--primary"
            onClick={handleGenerate}
            disabled={generating || publishing}
          >
            {generating ? 'Thinking with Gemini...' : 'Generate Draft with Gemini'}
          </button>
        </div>

        {activityLog.length > 0 && (
          <div className="admin-activity-log">
            <h3>Session Activity</h3>
            <ul>
              {activityLog.map((entry) => (
                <li key={entry.id}>
                  <span>{entry.time}</span>
                  <span>{entry.message}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Right column: Draft Review, Live Preview & Inline Editor */}
      <div className="admin-panel">
        <div className="admin-panel-header">
          <div>
            <h2>Draft Preview &amp; Approval</h2>
            <p className="admin-muted">
              Review and edit Gemini&apos;s structured output before publishing live.
            </p>
          </div>
        </div>

        {!proposal ? (
          <div className="admin-empty-preview">
            <p>No active draft yet.</p>
            <span>
              Submit an instruction on the left—Gemini will generate a structured draft and live
              preview here. Nothing touches your database until you click{' '}
              <strong>Approve &amp; Publish</strong>.
            </span>
          </div>
        ) : (
          <div className="admin-proposal-box">
            <div className="admin-proposal-meta">
              <span className={`admin-action-badge admin-action-badge--${proposal.action}`}>
                {proposal.action.toUpperCase()}
              </span>
              <span className="admin-entity-badge">{proposal.entity.toUpperCase()}</span>
              {proposal.targetId && (
                <span className="admin-id-pill">ID: {proposal.targetId.slice(0, 8)}...</span>
              )}
            </div>

            <p className="admin-proposal-summary">{proposal.summary}</p>

            {proposal.warnings.length > 0 && (
              <div className="admin-alert admin-alert--warn">
                <strong>Review notes:</strong>
                <ul>
                  {proposal.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Live mini visual preview */}
            {proposal.action !== 'delete' && (
              <div
                className="admin-live-preview"
                style={{ '--preview-accent': String(payload.accent || '#3b82f6') } as React.CSSProperties}
              >
                <span className="admin-preview-label">Live Card Preview</span>
                {proposal.entity === 'achievement' && (
                  <div className="admin-preview-card">
                    <strong>
                      {String(payload.place || 'Place')} &mdash; {String(payload.category || 'Category')}
                    </strong>
                    <span>{String(payload.event || 'Event')}</span>
                    <em>{String(payload.scope || 'Scope')}</em>
                  </div>
                )}
                {proposal.entity === 'project' && (
                  <div className="admin-preview-card">
                    <div className="admin-preview-title-row">
                      <strong>{String(payload.title || 'Project Title')}</strong>
                      {Boolean(payload.featured) && <span className="admin-mini-tag">Featured</span>}
                      {Boolean(payload.inDevelopment) && (
                        <span className="admin-mini-tag">In Development</span>
                      )}
                    </div>
                    <span>{String(payload.subtitle || 'Subtitle')}</span>
                    <p>{String(payload.description || '')}</p>
                    <div className="admin-preview-tags">
                      {(Array.isArray(payload.tags) ? payload.tags : []).map((t, i) => (
                        <span key={i}>{String(t)}</span>
                      ))}
                    </div>
                  </div>
                )}
                {proposal.entity === 'certificate' && (
                  <div className="admin-preview-card">
                    {filePreviewUrl && (
                      <img src={filePreviewUrl} alt="Certificate" className="admin-preview-cert-img" />
                    )}
                    <div className="admin-preview-title-row">
                      <strong>{String(payload.title || 'Certificate Title')}</strong>
                      {Boolean(payload.featured) && <span className="admin-mini-tag">Featured</span>}
                    </div>
                    <span>
                      {String(payload.issuer || 'Issuer')} &middot; {String(payload.date || 'Date')}
                    </span>
                    <p>{String(payload.description || '')}</p>
                  </div>
                )}
                {proposal.entity === 'skill' && (
                  <div className="admin-preview-card">
                    <strong>{String(payload.name || 'Skill Name')}</strong>
                    <span>Category: {String(payload.category || 'tools')}</span>
                  </div>
                )}
              </div>
            )}

            {/* Editable fields */}
            {proposal.action !== 'delete' && (
              <div className="admin-editor-grid">
                {proposal.entity === 'achievement' && (
                  <>
                    <label className="admin-field">
                      <span>Place</span>
                      <input
                        value={String(payload.place ?? '')}
                        onChange={(e) => updatePayloadField('place', e.target.value)}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Category</span>
                      <input
                        value={String(payload.category ?? '')}
                        onChange={(e) => updatePayloadField('category', e.target.value)}
                      />
                    </label>
                    <label className="admin-field admin-field--full">
                      <span>Event</span>
                      <input
                        value={String(payload.event ?? '')}
                        onChange={(e) => updatePayloadField('event', e.target.value)}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Scope</span>
                      <input
                        value={String(payload.scope ?? '')}
                        onChange={(e) => updatePayloadField('scope', e.target.value)}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Icon</span>
                      <select
                        value={String(payload.icon ?? 'star')}
                        onChange={(e) => updatePayloadField('icon', e.target.value as AchievementIcon)}
                      >
                        <option value="trophy">Trophy</option>
                        <option value="medal">Medal</option>
                        <option value="star">Star</option>
                      </select>
                    </label>
                    <label className="admin-field">
                      <span>Accent Color</span>
                      <div className="admin-color-row">
                        <input
                          type="color"
                          value={String(payload.accent || '#3b82f6')}
                          onChange={(e) => updatePayloadField('accent', e.target.value)}
                        />
                        <input
                          value={String(payload.accent || '#3b82f6')}
                          onChange={(e) => updatePayloadField('accent', e.target.value)}
                        />
                        <button
                          type="button"
                          className="admin-btn admin-btn--ghost admin-color-random-btn"
                          onClick={() =>
                            updatePayloadField(
                              'accent',
                              pickRandomAccent([String(payload.accent || '')])
                            )
                          }
                          title="Randomize accent color"
                        >
                          Randomize
                        </button>
                      </div>
                    </label>
                  </>
                )}

                {proposal.entity === 'certificate' && (
                  <>
                    <label className="admin-field admin-field--full">
                      <span>Title</span>
                      <input
                        value={String(payload.title ?? '')}
                        onChange={(e) => updatePayloadField('title', e.target.value)}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Issuer</span>
                      <input
                        value={String(payload.issuer ?? '')}
                        onChange={(e) => updatePayloadField('issuer', e.target.value)}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Date</span>
                      <input
                        value={String(payload.date ?? '')}
                        onChange={(e) => updatePayloadField('date', e.target.value)}
                      />
                    </label>
                    <label className="admin-field admin-field--full">
                      <span>Description</span>
                      <textarea
                        rows={3}
                        value={String(payload.description ?? '')}
                        onChange={(e) => updatePayloadField('description', e.target.value)}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Credential ID (optional)</span>
                      <input
                        value={String(payload.credentialId ?? '')}
                        onChange={(e) => updatePayloadField('credentialId', e.target.value || null)}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Verification / Certificate Link</span>
                      <input
                        value={String(payload.link ?? '')}
                        onChange={(e) => updatePayloadField('link', e.target.value || null)}
                        placeholder={attachedFile ? 'Auto-filled from uploaded file' : 'https://...'}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Accent Color</span>
                      <div className="admin-color-row">
                        <input
                          type="color"
                          value={String(payload.accent || '#3b82f6')}
                          onChange={(e) => updatePayloadField('accent', e.target.value)}
                        />
                        <input
                          value={String(payload.accent || '#3b82f6')}
                          onChange={(e) => updatePayloadField('accent', e.target.value)}
                        />
                        <button
                          type="button"
                          className="admin-btn admin-btn--ghost admin-color-random-btn"
                          onClick={() =>
                            updatePayloadField(
                              'accent',
                              pickRandomAccent([String(payload.accent || '')])
                            )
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
                        checked={Boolean(payload.featured)}
                        onChange={(e) => updatePayloadField('featured', e.target.checked)}
                      />
                      <span>Pin as Featured Certificate</span>
                    </label>
                    {previewTags && (
                      <div className="admin-field admin-field--full">
                        <span>Fallback Graphic Top Tag</span>
                        <input
                          value={previewTags.topLeft}
                          onChange={(e) =>
                            updatePayloadField('previewTags', {
                              ...previewTags,
                              topLeft: e.target.value,
                            })
                          }
                        />
                      </div>
                    )}
                  </>
                )}

                {proposal.entity === 'project' && (
                  <>
                    <label className="admin-field">
                      <span>Title</span>
                      <input
                        value={String(payload.title ?? '')}
                        onChange={(e) => updatePayloadField('title', e.target.value)}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Role</span>
                      <input
                        value={String(payload.role ?? '')}
                        onChange={(e) => updatePayloadField('role', e.target.value)}
                      />
                    </label>
                    <label className="admin-field admin-field--full">
                      <span>Subtitle</span>
                      <input
                        value={String(payload.subtitle ?? '')}
                        onChange={(e) => updatePayloadField('subtitle', e.target.value)}
                      />
                    </label>
                    <label className="admin-field admin-field--full">
                      <span>Description</span>
                      <textarea
                        rows={4}
                        value={String(payload.description ?? '')}
                        onChange={(e) => updatePayloadField('description', e.target.value)}
                      />
                    </label>
                    <label className="admin-field admin-field--full">
                      <span>Tags (comma separated)</span>
                      <input
                        value={
                          Array.isArray(payload.tags)
                            ? payload.tags.join(', ')
                            : String(payload.tags ?? '')
                        }
                        onChange={(e) =>
                          updatePayloadField(
                            'tags',
                            e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean)
                          )
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span>GitHub URL</span>
                      <input
                        value={String(payload.github ?? '')}
                        onChange={(e) => updatePayloadField('github', e.target.value || null)}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Live Demo URL</span>
                      <input
                        value={String(payload.live ?? '')}
                        onChange={(e) => updatePayloadField('live', e.target.value || null)}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Unique Accent Color</span>
                      <div className="admin-color-row">
                        <input
                          type="color"
                          value={String(payload.accent || '#3b82f6')}
                          onChange={(e) => updatePayloadField('accent', e.target.value)}
                        />
                        <input
                          value={String(payload.accent || '#3b82f6')}
                          onChange={(e) => updatePayloadField('accent', e.target.value)}
                        />
                        <button
                          type="button"
                          className="admin-btn admin-btn--ghost admin-color-random-btn"
                          onClick={() =>
                            updatePayloadField(
                              'accent',
                              pickRandomAccent([
                                ...projects
                                  .filter((p) => p.id !== proposal.targetId)
                                  .map((p) => p.accent),
                                String(payload.accent || ''),
                              ])
                            )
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
                          checked={Boolean(payload.featured)}
                          onChange={(e) => updatePayloadField('featured', e.target.checked)}
                        />
                        <span>Featured</span>
                      </label>
                      <label className="admin-checkbox">
                        <input
                          type="checkbox"
                          checked={Boolean(payload.inDevelopment)}
                          onChange={(e) => updatePayloadField('inDevelopment', e.target.checked)}
                        />
                        <span>In Development</span>
                      </label>
                    </div>
                  </>
                )}

                {proposal.entity === 'skill' && (
                  <>
                    <label className="admin-field">
                      <span>Skill Name</span>
                      <input
                        value={String(payload.name ?? '')}
                        onChange={(e) => updatePayloadField('name', e.target.value)}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Category</span>
                      <select
                        value={String(payload.category ?? 'tools')}
                        onChange={(e) =>
                          updatePayloadField('category', e.target.value as SkillCategory)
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
                        value={String(payload.iconUrl ?? '')}
                        onChange={(e) => updatePayloadField('iconUrl', e.target.value || null)}
                        placeholder="https://cdn.jsdelivr.net/gh/devicons/..."
                      />
                    </label>
                  </>
                )}
              </div>
            )}

            <div className="admin-actions-row">
              <button
                type="button"
                className={`admin-btn ${
                  proposal.action === 'delete' ? 'admin-btn--danger' : 'admin-btn--primary'
                }`}
                onClick={handlePublish}
                disabled={publishing}
              >
                {publishing
                  ? 'Publishing...'
                  : proposal.action === 'delete'
                    ? 'Confirm & Delete'
                    : 'Approve & Publish'}
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--ghost"
                onClick={() => setProposal(null)}
                disabled={publishing}
              >
                Discard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminAgentChat;
