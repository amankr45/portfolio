import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Save, Search, Trash2 } from 'lucide-react';
import {
  createSkill,
  createSkillCategory,
  deleteSkill,
  deleteSkillCategory,
  getSkillCategories,
  updateSkill,
  updateSkillCategory,
} from '../../../api';
import { extractFieldErrors } from '../../../utils/adminFormValidation';

const validateSkillFields = (draft) => {
  const nextErrors = {};
  const trimmedName = (draft.name || '').trim();
  if (!trimmedName) {
    nextErrors.name = 'Skill name is required.';
  } else if (trimmedName.length < 2) {
    nextErrors.name = 'Skill name must be at least 2 characters.';
  } else if (trimmedName.length > 100) {
    nextErrors.name = 'Skill name must be at most 100 characters.';
  }

  const prof = Number(draft.proficiency);
  if (draft.proficiency === '' || Number.isNaN(prof) || prof < 0 || prof > 100) {
    nextErrors.proficiency = 'Proficiency must be between 0 and 100.';
  }

  const order = Number(draft.display_order);
  if (draft.display_order !== '' && (Number.isNaN(order) || order < 0)) {
    nextErrors.display_order = 'Display order must be 0 or higher.';
  }

  return nextErrors;
};

export default function SkillsTab({ notify }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [isNewCat, setIsNewCat] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', display_order: 0 });
  const [catErrors, setCatErrors] = useState({});
  const [newSkill, setNewSkill] = useState({
    name: '',
    proficiency: 80,
    icon: '',
    display_order: 0,
  });
  const [newSkillErrors, setNewSkillErrors] = useState({});
  const [editingSkills, setEditingSkills] = useState({});
  const [skillErrors, setSkillErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const loadCategories = async (selectIdAfter) => {
    setLoading(true);
    try {
      const res = await getSkillCategories();
      const list = res.data || [];
      setCategories(list);

      const targetId = selectIdAfter || selectedId;
      const found = list.find((c) => c.id === targetId) || list[0];
      if (found && !isNewCat) {
        setSelectedId(found.id);
        setCatForm({ name: found.name, display_order: found.display_order ?? 0 });
        setCatErrors({});
        const draftMap = {};
        (found.skills || []).forEach((s) => {
          draftMap[s.id] = {
            name: s.name,
            proficiency: s.proficiency,
            icon: s.icon || '',
            display_order: s.display_order ?? 0,
          };
        });
        setEditingSkills(draftMap);
        setSkillErrors({});
        setNewSkill((prev) => ({
          ...prev,
          display_order: (found.skills || []).length,
        }));
      } else if (list.length === 0) {
        setIsNewCat(true);
        setSelectedId(null);
        setCatForm({ name: '', display_order: 0 });
        setCatErrors({});
      }
    } catch (err) {
      notify(err?.message || 'Failed to load skill categories.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.skills || []).some((s) => s.name.toLowerCase().includes(q))
    );
  }, [categories, search]);

  const activeCategory = categories.find((c) => c.id === selectedId);

  const selectCategory = (cat) => {
    setIsNewCat(false);
    setSelectedId(cat.id);
    setCatForm({ name: cat.name, display_order: cat.display_order ?? 0 });
    setCatErrors({});
    setNewSkillErrors({});
    setSkillErrors({});
    const draftMap = {};
    (cat.skills || []).forEach((s) => {
      draftMap[s.id] = {
        name: s.name,
        proficiency: s.proficiency,
        icon: s.icon || '',
        display_order: s.display_order ?? 0,
      };
    });
    setEditingSkills(draftMap);
    setNewSkill({
      name: '',
      proficiency: 80,
      icon: '',
      display_order: (cat.skills || []).length,
    });
  };

  const handleSaveCategory = async (event) => {
    event.preventDefault();
    const trimmedName = catForm.name.trim();
    const nextErrors = {};
    if (!trimmedName) {
      nextErrors.name = 'Category name is required.';
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Category name must be at least 2 characters.';
    } else if (trimmedName.length > 100) {
      nextErrors.name = 'Category name must be at most 100 characters.';
    }
    const order = Number(catForm.display_order);
    if (Number.isNaN(order) || order < 0) {
      nextErrors.display_order = 'Display order must be 0 or higher.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setCatErrors(nextErrors);
      notify('Please fix the highlighted category fields.', 'error');
      return;
    }

    setCatErrors({});
    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        display_order: order || 0,
      };
      if (isNewCat) {
        const res = await createSkillCategory(payload);
        setIsNewCat(false);
        notify('Skill category created.');
        await loadCategories(res.data?.id);
      } else {
        await updateSkillCategory(selectedId, payload);
        notify('Skill category updated.');
        await loadCategories(selectedId);
      }
    } catch (err) {
      const serverFieldErrors = extractFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setCatErrors(serverFieldErrors);
      }
      notify(err?.message || 'Failed to save skill category.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!selectedId || isNewCat) return;
    setSaving(true);
    try {
      await deleteSkillCategory(selectedId);
      setSelectedId(null);
      notify('Skill category deleted.');
      await loadCategories();
    } catch (err) {
      notify(err?.message || 'Failed to delete skill category.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = async (event) => {
    event.preventDefault();
    if (!selectedId) return;

    const validationErrors = validateSkillFields(newSkill);
    if (Object.keys(validationErrors).length > 0) {
      setNewSkillErrors(validationErrors);
      notify('Please fix the highlighted fields for the new skill.', 'error');
      return;
    }

    setNewSkillErrors({});
    setSaving(true);
    try {
      await createSkill(selectedId, {
        name: newSkill.name.trim(),
        proficiency: Number(newSkill.proficiency) || 0,
        icon: newSkill.icon.trim() || null,
        display_order: Number(newSkill.display_order) || 0,
      });
      setNewSkill({
        name: '',
        proficiency: 80,
        icon: '',
        display_order: (activeCategory?.skills?.length || 0) + 1,
      });
      notify('Skill added.');
      await loadCategories(selectedId);
    } catch (err) {
      const serverFieldErrors = extractFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setNewSkillErrors(serverFieldErrors);
      }
      notify(err?.message || 'Failed to add skill.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSkill = async (skillId) => {
    const draft = editingSkills[skillId];
    if (!draft) return;

    const validationErrors = validateSkillFields(draft);
    if (Object.keys(validationErrors).length > 0) {
      setSkillErrors((prev) => ({ ...prev, [skillId]: validationErrors }));
      notify('Please fix the highlighted skill fields before saving.', 'error');
      return;
    }

    setSkillErrors((prev) => {
      const next = { ...prev };
      delete next[skillId];
      return next;
    });

    setSaving(true);
    try {
      await updateSkill(skillId, {
        name: draft.name.trim(),
        proficiency: Number(draft.proficiency) || 0,
        icon: draft.icon.trim() || null,
        display_order: Number(draft.display_order) || 0,
      });
      notify('Skill updated.');
      await loadCategories(selectedId);
    } catch (err) {
      const serverFieldErrors = extractFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setSkillErrors((prev) => ({ ...prev, [skillId]: serverFieldErrors }));
      }
      notify(err?.message || 'Failed to update skill.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSkill = async (skillId) => {
    setSaving(true);
    try {
      await deleteSkill(skillId);
      notify('Skill removed.');
      await loadCategories(selectedId);
    } catch (err) {
      notify(err?.message || 'Failed to delete skill.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateSkillDraft = (skillId, field, value) => {
    setEditingSkills((prev) => ({
      ...prev,
      [skillId]: {
        ...(prev[skillId] || {}),
        [field]: value,
      },
    }));
    setSkillErrors((prev) => {
      if (!prev[skillId]?.[field]) return prev;
      const nextForSkill = { ...prev[skillId] };
      delete nextForSkill[field];
      return { ...prev, [skillId]: nextForSkill };
    });
  };

  const updateNewSkillField = (field, value) => {
    setNewSkill((prev) => ({ ...prev, [field]: value }));
    setNewSkillErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  return (
    <>
      <section className="cms-list-pane">
        <div className="cms-list-header">
          <div className="cms-list-header-row">
            <h1 className="cms-pane-title">Skills</h1>
            <button
              type="button"
              className="cms-btn cms-btn-primary cms-btn-sm"
              onClick={() => {
                setIsNewCat(true);
                setSelectedId(null);
                setCatForm({ name: '', display_order: categories.length });
                setCatErrors({});
              }}
            >
              <Plus size={14} />
              <span>New Category</span>
            </button>
          </div>
          <div className="cms-search-wrap">
            <Search size={15} className="cms-search-icon" />
            <input
              type="text"
              className="cms-search-input"
              placeholder="Search skills or categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="cms-list-body">
          {loading ? (
            <div className="cms-empty-state">Loading skills...</div>
          ) : filtered.length === 0 ? (
            <div className="cms-empty-state">No skill categories yet.</div>
          ) : (
            filtered.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`cms-list-row ${
                  !isNewCat && selectedId === cat.id ? 'selected' : ''
                }`}
                onClick={() => selectCategory(cat)}
              >
                <span className="cms-row-title">{cat.name}</span>
                <div className="cms-row-meta">
                  <span className="cms-row-code">Position {cat.display_order}</span>
                  <span className="cms-status-pill primary">
                    {(cat.skills || []).length} SKILLS
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      <main className="cms-editor-pane">
        <div className="cms-editor-header">
          <div className="cms-editor-title-group">
            <h2 className="cms-pane-title">
              {isNewCat ? 'New Skill Category' : 'Edit Skill Category'}
            </h2>
            {!isNewCat && activeCategory && (
              <span className="cms-code-badge">
                {(activeCategory.skills || []).length} ITEMS
              </span>
            )}
          </div>
          {!isNewCat && selectedId && (
            <button
              type="button"
              className="cms-btn cms-btn-danger-ghost cms-btn-sm"
              onClick={handleDeleteCategory}
              disabled={saving}
            >
              <Trash2 size={15} />
              <span>Delete Category</span>
            </button>
          )}
        </div>

        <div className="cms-editor-scroll">
          <div className="cms-form-container">
            <form
              id="skill-category-form"
              onSubmit={handleSaveCategory}
              className="cms-grid-12"
              noValidate
            >
              <div className="cms-col-7 cms-field">
                <label className="cms-label" htmlFor="skill-cat-name">
                  Category Name <span className="cms-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="skill-cat-name"
                  className={`cms-input ${catErrors.name ? 'cms-input-error' : ''}`}
                  type="text"
                  value={catForm.name}
                  onChange={(e) => {
                    setCatForm({ ...catForm, name: e.target.value });
                    setCatErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  placeholder="Backend Engineering"
                  aria-invalid={Boolean(catErrors.name)}
                  aria-describedby={catErrors.name ? 'skill-cat-name-error' : undefined}
                  required
                />
                <span className="cms-field-hint">2–100 characters</span>
                {catErrors.name && (
                  <span id="skill-cat-name-error" className="cms-field-error" role="alert">
                    {catErrors.name}
                  </span>
                )}
              </div>
              <div className="cms-col-5 cms-field">
                <label className="cms-label" htmlFor="skill-cat-order">
                  Display Order
                </label>
                <input
                  id="skill-cat-order"
                  className={`cms-input mono ${catErrors.display_order ? 'cms-input-error' : ''}`}
                  type="number"
                  min={0}
                  value={catForm.display_order}
                  onChange={(e) => {
                    setCatForm({ ...catForm, display_order: e.target.value });
                    setCatErrors((prev) => ({ ...prev, display_order: undefined }));
                  }}
                  aria-invalid={Boolean(catErrors.display_order)}
                />
                <span className="cms-field-hint">0 or higher</span>
                {catErrors.display_order && (
                  <span className="cms-field-error" role="alert">
                    {catErrors.display_order}
                  </span>
                )}
              </div>
            </form>

            {!isNewCat && activeCategory && (
              <>
                <div className="cms-field">
                  <label className="cms-label">Skills in {activeCategory.name}</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {(activeCategory.skills || []).map((skill) => {
                      const draft = editingSkills[skill.id] || {
                        name: skill.name,
                        proficiency: skill.proficiency,
                        icon: skill.icon || '',
                        display_order: skill.display_order ?? 0,
                      };
                      const rowErrors = skillErrors[skill.id] || {};
                      return (
                        <div key={skill.id} className="cms-skill-item-card">
                          <div className="cms-grid-12" style={{ alignItems: 'start' }}>
                            <div className="cms-col-4 cms-field">
                              <label className="cms-label" htmlFor={`skill-name-${skill.id}`}>
                                Skill Name <span className="cms-required" aria-hidden="true">*</span>
                              </label>
                              <input
                                id={`skill-name-${skill.id}`}
                                className={`cms-input ${rowErrors.name ? 'cms-input-error' : ''}`}
                                type="text"
                                value={draft.name}
                                onChange={(e) =>
                                  updateSkillDraft(skill.id, 'name', e.target.value)
                                }
                                aria-invalid={Boolean(rowErrors.name)}
                              />
                              <span className="cms-field-hint">2–100 chars</span>
                              {rowErrors.name && (
                                <span className="cms-field-error" role="alert">
                                  {rowErrors.name}
                                </span>
                              )}
                            </div>

                            <div className="cms-col-2 cms-field">
                              <label className="cms-label" htmlFor={`skill-prof-${skill.id}`}>
                                Level % <span className="cms-required" aria-hidden="true">*</span>
                              </label>
                              <input
                                id={`skill-prof-${skill.id}`}
                                className={`cms-input mono ${
                                  rowErrors.proficiency ? 'cms-input-error' : ''
                                }`}
                                type="number"
                                min={0}
                                max={100}
                                value={draft.proficiency}
                                onChange={(e) =>
                                  updateSkillDraft(skill.id, 'proficiency', e.target.value)
                                }
                                aria-invalid={Boolean(rowErrors.proficiency)}
                              />
                              <span className="cms-field-hint">0–100</span>
                              {rowErrors.proficiency && (
                                <span className="cms-field-error" role="alert">
                                  {rowErrors.proficiency}
                                </span>
                              )}
                            </div>

                            <div className="cms-col-3 cms-field">
                              <label className="cms-label" htmlFor={`skill-icon-${skill.id}`}>
                                Icon Key
                              </label>
                              <input
                                id={`skill-icon-${skill.id}`}
                                className="cms-input mono"
                                type="text"
                                placeholder="e.g. python"
                                value={draft.icon ?? ''}
                                onChange={(e) =>
                                  updateSkillDraft(skill.id, 'icon', e.target.value)
                                }
                              />
                              <span className="cms-field-hint">Optional key</span>
                            </div>

                            <div className="cms-col-3 cms-field">
                              <label className="cms-label" htmlFor={`skill-order-${skill.id}`}>
                                Order
                              </label>
                              <input
                                id={`skill-order-${skill.id}`}
                                className={`cms-input mono ${
                                  rowErrors.display_order ? 'cms-input-error' : ''
                                }`}
                                type="number"
                                min={0}
                                value={draft.display_order ?? 0}
                                onChange={(e) =>
                                  updateSkillDraft(skill.id, 'display_order', e.target.value)
                                }
                                aria-invalid={Boolean(rowErrors.display_order)}
                              />
                              {rowErrors.display_order && (
                                <span className="cms-field-error" role="alert">
                                  {rowErrors.display_order}
                                </span>
                              )}
                            </div>
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 12,
                            }}
                          >
                            <div className="cms-skill-bar-track" style={{ flex: 1 }}>
                              <div
                                className="cms-skill-bar-fill"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.max(0, Number(draft.proficiency) || 0)
                                  )}%`,
                                }}
                              />
                            </div>
                            <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                              <button
                                type="button"
                                className="cms-btn cms-btn-secondary cms-btn-sm"
                                onClick={() => handleUpdateSkill(skill.id)}
                                disabled={saving}
                              >
                                <Save size={13} />
                                <span>Save</span>
                              </button>
                              <button
                                type="button"
                                className="cms-btn cms-btn-danger-ghost cms-btn-sm"
                                onClick={() => handleDeleteSkill(skill.id)}
                                disabled={saving}
                                aria-label={`Delete ${skill.name}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <form
                  onSubmit={handleAddSkill}
                  className="cms-skill-item-card"
                  style={{ borderStyle: 'dashed' }}
                  noValidate
                >
                  <span className="cms-label">Add New Skill</span>
                  <div className="cms-grid-12" style={{ alignItems: 'start' }}>
                    <div className="cms-col-4 cms-field">
                      <label className="cms-label" htmlFor="new-skill-name">
                        Name <span className="cms-required" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="new-skill-name"
                        className={`cms-input ${newSkillErrors.name ? 'cms-input-error' : ''}`}
                        type="text"
                        placeholder="FastAPI"
                        value={newSkill.name}
                        onChange={(e) => updateNewSkillField('name', e.target.value)}
                        aria-invalid={Boolean(newSkillErrors.name)}
                        required
                      />
                      <span className="cms-field-hint">2–100 characters</span>
                      {newSkillErrors.name && (
                        <span className="cms-field-error" role="alert">
                          {newSkillErrors.name}
                        </span>
                      )}
                    </div>
                    <div className="cms-col-2 cms-field">
                      <label className="cms-label" htmlFor="new-skill-prof">
                        Level % <span className="cms-required" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="new-skill-prof"
                        className={`cms-input mono ${
                          newSkillErrors.proficiency ? 'cms-input-error' : ''
                        }`}
                        type="number"
                        min={0}
                        max={100}
                        value={newSkill.proficiency}
                        onChange={(e) =>
                          updateNewSkillField('proficiency', e.target.value)
                        }
                        aria-invalid={Boolean(newSkillErrors.proficiency)}
                      />
                      <span className="cms-field-hint">0–100</span>
                      {newSkillErrors.proficiency && (
                        <span className="cms-field-error" role="alert">
                          {newSkillErrors.proficiency}
                        </span>
                      )}
                    </div>
                    <div className="cms-col-3 cms-field">
                      <label className="cms-label" htmlFor="new-skill-icon">
                        Icon Key
                      </label>
                      <input
                        id="new-skill-icon"
                        className="cms-input mono"
                        type="text"
                        placeholder="e.g. fastapi"
                        value={newSkill.icon}
                        onChange={(e) => updateNewSkillField('icon', e.target.value)}
                      />
                      <span className="cms-field-hint">Optional key</span>
                    </div>
                    <div className="cms-col-3 cms-field">
                      <label className="cms-label" htmlFor="new-skill-order">
                        Display Order
                      </label>
                      <input
                        id="new-skill-order"
                        className={`cms-input mono ${
                          newSkillErrors.display_order ? 'cms-input-error' : ''
                        }`}
                        type="number"
                        min={0}
                        value={newSkill.display_order}
                        onChange={(e) =>
                          updateNewSkillField('display_order', e.target.value)
                        }
                        aria-invalid={Boolean(newSkillErrors.display_order)}
                      />
                      {newSkillErrors.display_order && (
                        <span className="cms-field-error" role="alert">
                          {newSkillErrors.display_order}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="submit"
                      className="cms-btn cms-btn-primary cms-btn-sm"
                      disabled={saving}
                    >
                      <Plus size={14} />
                      <span>Add Skill</span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>

        <footer className="cms-editor-footer">
          <div className="cms-footer-actions">
            <button
              type="submit"
              form="skill-category-form"
              className="cms-btn cms-btn-primary"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </footer>
      </main>
    </>
  );
}
