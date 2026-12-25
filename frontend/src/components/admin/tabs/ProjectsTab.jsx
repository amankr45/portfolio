import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Plus, Search, Trash2, X } from 'lucide-react';
import {
  createProject,
  deleteProject,
  getProjects,
  updateProject,
} from '../../../api';
import FileUploadDropzone from '../FileUploadDropzone';
import InlineErrorBanner from '../InlineErrorBanner';
import { ListRowSkeletons } from '../AdminSkeletons';

const EMPTY_PROJECT = {
  title: '',
  code_name: '',
  status: 'DEPLOYED',
  featured: false,
  description: '',
  github_url: '',
  live_url: '',
  image_url: '',
  display_order: 0,
  technologies: [],
  highlights: [],
};

const statusPillClass = (status) => {
  const s = (status || '').toUpperCase();
  if (s === 'DEPLOYED') return 'primary';
  if (s === 'ACTIVE') return 'secondary';
  if (s === 'IN_DEV') return 'tertiary';
  return 'muted';
};

const mapProjectToForm = (project) => ({
  title: project.title || '',
  code_name: project.code_name || '',
  status: project.status || 'DEPLOYED',
  featured: Boolean(project.featured),
  description: project.description || '',
  github_url: project.github_url || '',
  live_url: project.live_url || '',
  image_url: project.image_url || '',
  display_order: project.display_order ?? 0,
  technologies: (project.technologies || []).map((t) =>
    typeof t === 'string' ? t : t.technology
  ),
  highlights: (project.highlights || []).map((h) =>
    typeof h === 'string' ? h : h.highlight
  ),
});

export default function ProjectsTab({ notify }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [mobileView, setMobileView] = useState('list');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [techInput, setTechInput] = useState('');
  const [highlightInput, setHighlightInput] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProjects = async (selectIdAfter) => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await getProjects();
      const list = response.data || [];
      setProjects(list);

      if (selectIdAfter) {
        const found = list.find((p) => p.id === selectIdAfter);
        if (found) {
          setSelectedId(found.id);
          setIsNew(false);
          setForm(mapProjectToForm(found));
          return;
        }
      }

      if (list.length > 0 && !isNew) {
        const current = list.find((p) => p.id === selectedId) || list[0];
        setSelectedId(current.id);
        setForm(mapProjectToForm(current));
      } else if (list.length === 0) {
        setSelectedId(null);
        setIsNew(true);
        setForm(EMPTY_PROJECT);
      }
    } catch (err) {
      const message = err?.message || 'Failed to load projects.';
      setLoadError(message);
      notify(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.code_name.toLowerCase().includes(q) ||
        (p.status || '').toLowerCase().includes(q)
    );
  }, [projects, search]);

  const handleSelect = (project) => {
    setIsNew(false);
    setSelectedId(project.id);
    setForm(mapProjectToForm(project));
    setTechInput('');
    setHighlightInput('');
    setMobileView('editor');
  };

  const handleNew = () => {
    setIsNew(true);
    setSelectedId(null);
    setForm({ ...EMPTY_PROJECT, display_order: projects.length });
    setTechInput('');
    setHighlightInput('');
    setMobileView('editor');
  };

  const handleDiscard = () => {
    if (isNew) {
      if (projects.length > 0) {
        handleSelect(projects[0]);
      } else {
        setForm(EMPTY_PROJECT);
      }
    } else {
      const existing = projects.find((p) => p.id === selectedId);
      if (existing) setForm(mapProjectToForm(existing));
    }
  };

  const addTech = () => {
    const val = techInput.trim();
    if (!val) return;
    if (!form.technologies.includes(val)) {
      setForm((prev) => ({
        ...prev,
        technologies: [...prev.technologies, val],
      }));
    }
    setTechInput('');
  };

  const removeTech = (tech) => {
    setForm((prev) => ({
      ...prev,
      technologies: prev.technologies.filter((t) => t !== tech),
    }));
  };

  const addHighlight = () => {
    const val = highlightInput.trim();
    if (!val) return;
    setForm((prev) => ({
      ...prev,
      highlights: [...prev.highlights, val],
    }));
    setHighlightInput('');
  };

  const removeHighlight = (index) => {
    setForm((prev) => ({
      ...prev,
      highlights: prev.highlights.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async (event) => {
    event?.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        code_name: form.code_name.trim(),
        description: form.description.trim(),
        github_url: form.github_url.trim(),
        live_url: form.live_url.trim() || null,
        image_url: form.image_url.trim() || null,
        status: form.status,
        featured: Boolean(form.featured),
        display_order: Number(form.display_order) || 0,
        technologies: form.technologies.map((technology) => ({ technology })),
        highlights: form.highlights.map((highlight) => ({ highlight })),
      };

      if (isNew) {
        const res = await createProject(payload);
        notify('Project created successfully.');
        await loadProjects(res.data?.id);
      } else {
        const res = await updateProject(selectedId, payload);
        notify('Project updated successfully.');
        await loadProjects(res.data?.id || selectedId);
      }
    } catch (err) {
      notify(err?.message || 'Failed to save project.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (isNew || !selectedId) return;
    setSaving(true);
    try {
      await deleteProject(selectedId);
      notify('Project deleted.');
      setSelectedId(null);
      await loadProjects();
    } catch (err) {
      notify(err?.message || 'Failed to delete project.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <section className={`cms-list-pane ${mobileView === 'editor' ? 'cms-mobile-hidden' : ''}`}>
        <div className="cms-list-header">
          <div className="cms-list-header-row">
            <h1 className="cms-pane-title">Projects</h1>
            <button
              type="button"
              className="cms-btn cms-btn-primary cms-btn-sm"
              onClick={handleNew}
            >
              <Plus size={14} />
              <span>New Project</span>
            </button>
          </div>
          <div className="cms-search-wrap">
            <Search size={15} className="cms-search-icon" />
            <input
              type="text"
              className="cms-search-input"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="cms-list-body">
          {loading ? (
            <ListRowSkeletons label="Loading projects..." />
          ) : loadError ? (
            <InlineErrorBanner
              title="Failed to load projects"
              message={loadError}
              onRetry={() => loadProjects()}
              retrying={loading}
            />
          ) : filtered.length === 0 ? (
            <div className="cms-empty-state">No projects found.</div>
          ) : (
            filtered.map((project) => (
              <button
                key={project.id}
                type="button"
                className={`cms-list-row ${
                  !isNew && selectedId === project.id ? 'selected' : ''
                }`}
                onClick={() => handleSelect(project)}
              >
                <span className="cms-row-title">{project.title}</span>
                <div className="cms-row-meta">
                  <span className="cms-row-code">{project.code_name}</span>
                  <span
                    className={`cms-status-pill ${statusPillClass(project.status)}`}
                  >
                    {project.status}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      <main className={`cms-editor-pane ${mobileView === 'list' ? 'cms-mobile-hidden' : ''}`}>
        <div className="cms-editor-header">
          <div className="cms-editor-title-group">
            <button
              type="button"
              className="cms-btn cms-btn-secondary cms-btn-sm cms-mobile-back-btn"
              onClick={() => setMobileView('list')}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to list</span>
            </button>
            <h2 className="cms-pane-title">
              {isNew ? 'New Project' : 'Edit Project'}
            </h2>
            {form.code_name && (
              <span className="cms-code-badge">{form.code_name}</span>
            )}
          </div>
          {!isNew && selectedId && (
            <button
              type="button"
              className="cms-btn cms-btn-danger-ghost cms-btn-sm"
              onClick={handleDelete}
              disabled={saving}
            >
              <Trash2 size={15} />
              <span>Delete</span>
            </button>
          )}
        </div>

        <form className="cms-editor-scroll" id="project-editor-form" onSubmit={handleSave}>
          <div className="cms-form-container">
            <div className="cms-grid-12">
              <div className="cms-col-7 cms-field">
                <label className="cms-label" htmlFor="project-title">
                  Title
                </label>
                <input
                  id="project-title"
                  className="cms-input"
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Personal Portfolio Website"
                  required
                />
              </div>
              <div className="cms-col-5 cms-field">
                <label className="cms-label" htmlFor="project-codename">
                  Code Name
                </label>
                <input
                  id="project-codename"
                  className="cms-input mono"
                  type="text"
                  value={form.code_name}
                  onChange={(e) =>
                    setForm({ ...form, code_name: e.target.value })
                  }
                  placeholder="PROJECT_FOLIO"
                  required
                />
              </div>
            </div>

            <div className="cms-grid-12" style={{ alignItems: 'end' }}>
              <div className="cms-col-6 cms-field">
                <label className="cms-label" htmlFor="project-status">
                  Status
                </label>
                <select
                  id="project-status"
                  className="cms-select mono accent-text"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="DEPLOYED">DEPLOYED</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="IN_DEV">IN_DEV</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
              <div className="cms-col-6">
                <div className="cms-toggle-card">
                  <div>
                    <span className="cms-toggle-title">Featured Project</span>
                    <span className="cms-toggle-sub">
                      Pin to portfolio homepage
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.featured}
                    aria-label="Toggle Featured Project"
                    className={`cms-switch ${form.featured ? 'checked' : ''}`}
                    onClick={() =>
                      setForm((prev) => ({ ...prev, featured: !prev.featured }))
                    }
                  >
                    <span className="cms-switch-knob" />
                  </button>
                </div>
              </div>
            </div>

            <div className="cms-field">
              <label className="cms-label" htmlFor="project-description">
                Description
              </label>
              <textarea
                id="project-description"
                className="cms-textarea"
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Describe the project architecture and impact..."
                required
              />
            </div>

            <div className="cms-grid-12">
              <div className="cms-col-6 cms-field">
                <label className="cms-label" htmlFor="project-github">
                  GitHub URL
                </label>
                <input
                  id="project-github"
                  className="cms-input"
                  type="url"
                  value={form.github_url}
                  onChange={(e) =>
                    setForm({ ...form, github_url: e.target.value })
                  }
                  placeholder="https://github.com/amankr45/portfolio"
                  required
                />
              </div>
              <div className="cms-col-6 cms-field">
                <label className="cms-label" htmlFor="project-live">
                  Live URL
                </label>
                <input
                  id="project-live"
                  className="cms-input"
                  type="url"
                  value={form.live_url}
                  onChange={(e) =>
                    setForm({ ...form, live_url: e.target.value })
                  }
                  placeholder="https://aman.dev"
                />
              </div>
            </div>

            <div className="cms-field">
              <label className="cms-label" htmlFor="tech-stack-input">
                Tech Stack
              </label>
              <div className="cms-chips-box">
                {form.technologies.map((tech) => (
                  <span key={tech} className="cms-chip">
                    <span>{tech}</span>
                    <button
                      type="button"
                      className="cms-chip-remove"
                      aria-label={`Remove ${tech}`}
                      onClick={() => removeTech(tech)}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
                <input
                  id="tech-stack-input"
                  type="text"
                  className="cms-chip-input"
                  placeholder="+ Add technology (press Enter)..."
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTech();
                    }
                  }}
                />
              </div>
            </div>

            <div className="cms-field">
              <label className="cms-label" htmlFor="project-highlight-input">
                Key Highlights
              </label>
              <div className="cms-highlights-list">
                {form.highlights.map((item, idx) => (
                  <div key={`${item}-${idx}`} className="cms-highlight-row">
                    <input
                      className="cms-input"
                      type="text"
                      value={item}
                      onChange={(e) => {
                        const updated = [...form.highlights];
                        updated[idx] = e.target.value;
                        setForm({ ...form, highlights: updated });
                      }}
                    />
                    <button
                      type="button"
                      className="cms-btn cms-btn-danger-ghost cms-btn-sm"
                      onClick={() => removeHighlight(idx)}
                      aria-label="Remove highlight"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
                <div className="cms-highlight-row">
                  <input
                    id="project-highlight-input"
                    className="cms-input"
                    type="text"
                    placeholder="+ Add highlight..."
                    value={highlightInput}
                    onChange={(e) => setHighlightInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addHighlight();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="cms-btn cms-btn-secondary cms-btn-sm"
                    onClick={addHighlight}
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            <FileUploadDropzone
              label="Project Image"
              folder="projects"
              accept="image/png,image/jpeg,image/webp"
              buttonText="Upload Image"
              currentUrl={form.image_url}
              onUploaded={(url) => {
                setForm((prev) => ({ ...prev, image_url: url }));
                notify('Project image uploaded. Click Save Changes to persist.');
              }}
              onError={(msg) => notify(msg, 'error')}
            />

            <div className="cms-grid-12">
              <div className="cms-col-7 cms-field">
                <label className="cms-label" htmlFor="project-image-url">
                  Image URL
                </label>
                <input
                  id="project-image-url"
                  className="cms-input mono"
                  type="url"
                  value={form.image_url}
                  onChange={(e) =>
                    setForm({ ...form, image_url: e.target.value })
                  }
                  placeholder="https://..."
                />
              </div>
              <div className="cms-col-5 cms-field">
                <label className="cms-label" htmlFor="project-order">
                  Display Order
                </label>
                <input
                  id="project-order"
                  className="cms-input mono"
                  type="number"
                  min={0}
                  value={form.display_order}
                  onChange={(e) =>
                    setForm({ ...form, display_order: e.target.value })
                  }
                />
              </div>
            </div>
          </div>
        </form>

        <footer className="cms-editor-footer">
          <div className="cms-footer-actions">
            <button
              type="button"
              className="cms-btn cms-btn-secondary"
              onClick={handleDiscard}
              disabled={saving}
            >
              Discard
            </button>
            <button
              type="submit"
              form="project-editor-form"
              className="cms-btn cms-btn-primary"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </footer>
      </main>
    </>
  );
}
