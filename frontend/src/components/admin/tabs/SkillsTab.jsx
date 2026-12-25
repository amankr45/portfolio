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
import ConfirmDialog from '../ConfirmDialog';
import useUnsavedChanges from '../../../hooks/useUnsavedChanges';

const EMPTY_NEW_SKILL = {
  name: '',
  proficiency: 80,
  icon: '',
  display_order: 0,
};

const buildSkillDraftMap = (skills = []) => {
  const draftMap = {};
  skills.forEach((s) => {
    draftMap[s.id] = {
      name: s.name,
      proficiency: s.proficiency,
      icon: s.icon || '',
      display_order: s.display_order ?? 0,
    };
  });
  return draftMap;
};

export default function SkillsTab({ notify, onDirtyChange }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [isNewCat, setIsNewCat] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', display_order: 0 });
  const [baselineCatForm, setBaselineCatForm] = useState({
    name: '',
    display_order: 0,
  });
  const [newSkill, setNewSkill] = useState(EMPTY_NEW_SKILL);
  const [editingSkills, setEditingSkills] = useState({});
  const [baselineEditingSkills, setBaselineEditingSkills] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);

  const currentSnapshot = useMemo(
    () => ({ catForm, editingSkills, newSkill }),
    [catForm, editingSkills, newSkill]
  );
  const baselineSnapshot = useMemo(
    () => ({
      catForm: baselineCatForm,
      editingSkills: baselineEditingSkills,
      newSkill: EMPTY_NEW_SKILL,
    }),
    [baselineCatForm, baselineEditingSkills]
  );
  const isDirty = useUnsavedChanges(currentSnapshot, baselineSnapshot, {
    enabled: !loading,
    onDirtyChange,
  });

  const loadCategories = async (selectIdAfter) => {
    setLoading(true);
    try {
      const res = await getSkillCategories();
      const list = res.data || [];
      setCategories(list);

      if (selectIdAfter) {
        const found = list.find((c) => c.id === selectIdAfter);
        if (found) {
          const nextCat = {
            name: found.name,
            display_order: found.display_order ?? 0,
          };
          const draftMap = buildSkillDraftMap(found.skills);
          setIsNewCat(false);
          setSelectedId(found.id);
          setCatForm(nextCat);
          setBaselineCatForm(nextCat);
          setEditingSkills(draftMap);
          setBaselineEditingSkills(draftMap);
          return;
        }
      }

      const found = list.find((c) => c.id === selectedId) || list[0];
      if (found && !isNewCat) {
        const nextCat = {
          name: found.name,
          display_order: found.display_order ?? 0,
        };
        const draftMap = buildSkillDraftMap(found.skills);
        setSelectedId(found.id);
        setCatForm(nextCat);
        setBaselineCatForm(nextCat);
        setEditingSkills(draftMap);
        setBaselineEditingSkills(draftMap);
      } else if (list.length === 0) {
        const emptyCat = { name: '', display_order: 0 };
        setIsNewCat(true);
        setSelectedId(null);
        setCatForm(emptyCat);
        setBaselineCatForm(emptyCat);
        setEditingSkills({});
        setBaselineEditingSkills({});
        setNewSkill(EMPTY_NEW_SKILL);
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

  const applySelectCategory = (cat) => {
    const nextCat = { name: cat.name, display_order: cat.display_order ?? 0 };
    const draftMap = buildSkillDraftMap(cat.skills);
    setIsNewCat(false);
    setSelectedId(cat.id);
    setCatForm(nextCat);
    setBaselineCatForm(nextCat);
    setEditingSkills(draftMap);
    setBaselineEditingSkills(draftMap);
    setNewSkill(EMPTY_NEW_SKILL);
  };

  const selectCategory = (cat) => {
    if (!isNewCat && selectedId === cat.id) return;
    if (isDirty) {
      setPendingAction({
        title: 'Discard unsaved skill changes?',
        description: `Switching to "${cat.name}" will discard your unsaved category or skill edits.`,
        confirmLabel: 'Discard & Switch',
        action: () => applySelectCategory(cat),
      });
      return;
    }
    applySelectCategory(cat);
  };

  const applyNewCategory = () => {
    const nextCat = { name: '', display_order: categories.length };
    setIsNewCat(true);
    setSelectedId(null);
    setCatForm(nextCat);
    setBaselineCatForm(nextCat);
    setEditingSkills({});
    setBaselineEditingSkills({});
    setNewSkill(EMPTY_NEW_SKILL);
  };

  const handleNewCategory = () => {
    if (isNewCat && !isDirty) return;
    if (isDirty) {
      setPendingAction({
        title: 'Discard unsaved skill changes?',
        description:
          'Creating a new category will discard your current unsaved category or skill edits.',
        confirmLabel: 'Discard & Create New',
        action: applyNewCategory,
      });
      return;
    }
    applyNewCategory();
  };

  const handleSaveCategory = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: catForm.name.trim(),
        display_order: Number(catForm.display_order) || 0,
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
      setDeleteTarget(null);
      setSelectedId(null);
      notify('Skill category deleted.');
      await loadCategories();
    } catch (err) {
      notify(err?.message || 'Failed to delete skill category.', 'error');
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = async (event) => {
    event.preventDefault();
    if (!selectedId || !newSkill.name.trim()) return;
    setSaving(true);
    try {
      await createSkill(selectedId, {
        name: newSkill.name.trim(),
        proficiency: Number(newSkill.proficiency) || 0,
        icon: newSkill.icon.trim() || null,
        display_order: Number(newSkill.display_order) || 0,
      });
      setNewSkill(EMPTY_NEW_SKILL);
      notify('Skill added.');
      await loadCategories(selectedId);
    } catch (err) {
      notify(err?.message || 'Failed to add skill.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSkill = async (skillId) => {
    const draft = editingSkills[skillId];
    if (!draft) return;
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
      notify(err?.message || 'Failed to update skill.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSkill = async (skillId) => {
    setSaving(true);
    try {
      await deleteSkill(skillId);
      setDeleteTarget(null);
      notify('Skill removed.');
      await loadCategories(selectedId);
    } catch (err) {
      notify(err?.message || 'Failed to delete skill.', 'error');
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'category') {
      handleDeleteCategory();
    } else if (deleteTarget.type === 'skill' && deleteTarget.skill) {
      handleDeleteSkill(deleteTarget.skill.id);
    }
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
              onClick={handleNewCategory}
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
                  <span className="cms-row-code">ORDER_{cat.display_order}</span>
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
            {isDirty && (
              <span className="cms-unsaved-badge">
                <span className="cms-unsaved-dot" aria-hidden="true" />
                <span>Unsaved changes</span>
              </span>
            )}
          </div>
          {!isNewCat && selectedId && (
            <button
              type="button"
              className="cms-btn cms-btn-danger-ghost cms-btn-sm"
              onClick={() =>
                setDeleteTarget({ type: 'category', category: activeCategory })
              }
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
            >
              <div className="cms-col-7 cms-field">
                <label className="cms-label" htmlFor="skill-cat-name">
                  Category Name
                </label>
                <input
                  id="skill-cat-name"
                  className="cms-input"
                  type="text"
                  value={catForm.name}
                  onChange={(e) =>
                    setCatForm({ ...catForm, name: e.target.value })
                  }
                  placeholder="Backend Engineering"
                  required
                />
              </div>
              <div className="cms-col-5 cms-field">
                <label className="cms-label" htmlFor="skill-cat-order">
                  Display Order
                </label>
                <input
                  id="skill-cat-order"
                  className="cms-input mono"
                  type="number"
                  min={0}
                  value={catForm.display_order}
                  onChange={(e) =>
                    setCatForm({ ...catForm, display_order: e.target.value })
                  }
                />
              </div>
            </form>

            {!isNewCat && activeCategory && (
              <>
                <div className="cms-field">
                  <label className="cms-label">Skills in {activeCategory.name}</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {(activeCategory.skills || []).map((skill) => {
                      const draft = editingSkills[skill.id] || skill;
                      return (
                        <div key={skill.id} className="cms-skill-item-card">
                          <div className="cms-grid-12" style={{ alignItems: 'end' }}>
                            <div className="cms-col-5 cms-field">
                              <label className="cms-label">Skill Name</label>
                              <input
                                className="cms-input"
                                type="text"
                                value={draft.name}
                                onChange={(e) =>
                                  setEditingSkills((prev) => ({
                                    ...prev,
                                    [skill.id]: { ...draft, name: e.target.value },
                                  }))
                                }
                              />
                            </div>
                            <div className="cms-col-3 cms-field">
                              <label className="cms-label">Proficiency %</label>
                              <input
                                className="cms-input mono"
                                type="number"
                                min={0}
                                max={100}
                                value={draft.proficiency}
                                onChange={(e) =>
                                  setEditingSkills((prev) => ({
                                    ...prev,
                                    [skill.id]: {
                                      ...draft,
                                      proficiency: e.target.value,
                                    },
                                  }))
                                }
                              />
                            </div>
                            <div
                              className="cms-col-4"
                              style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}
                            >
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
                                onClick={() =>
                                  setDeleteTarget({ type: 'skill', skill })
                                }
                                disabled={saving}
                                aria-label={`Delete ${skill.name}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                          <div className="cms-skill-bar-track">
                            <div
                              className="cms-skill-bar-fill"
                              style={{
                                width: `${Math.min(100, Math.max(0, Number(draft.proficiency) || 0))}%`,
                              }}
                            />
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
                >
                  <span className="cms-label">Add New Skill</span>
                  <div className="cms-grid-12" style={{ alignItems: 'end' }}>
                    <div className="cms-col-5 cms-field">
                      <label className="cms-label" htmlFor="new-skill-name">
                        Name
                      </label>
                      <input
                        id="new-skill-name"
                        className="cms-input"
                        type="text"
                        placeholder="FastAPI"
                        value={newSkill.name}
                        onChange={(e) =>
                          setNewSkill({ ...newSkill, name: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="cms-col-4 cms-field">
                      <label className="cms-label" htmlFor="new-skill-prof">
                        Proficiency (0-100)
                      </label>
                      <input
                        id="new-skill-prof"
                        className="cms-input mono"
                        type="number"
                        min={0}
                        max={100}
                        value={newSkill.proficiency}
                        onChange={(e) =>
                          setNewSkill({
                            ...newSkill,
                            proficiency: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="cms-col-3">
                      <button
                        type="submit"
                        className="cms-btn cms-btn-primary cms-btn-sm"
                        style={{ width: '100%' }}
                        disabled={saving}
                      >
                        <Plus size={14} />
                        <span>Add Skill</span>
                      </button>
                    </div>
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant="danger"
        title={
          deleteTarget?.type === 'category'
            ? `Delete category "${deleteTarget.category?.name || catForm.name}"?`
            : `Delete skill "${deleteTarget?.skill?.name || ''}"?`
        }
        description={
          deleteTarget?.type === 'category'
            ? `This will permanently delete the "${deleteTarget.category?.name || catForm.name}" category. This action cannot be undone.`
            : `This will permanently remove "${deleteTarget?.skill?.name || ''}" from "${activeCategory?.name || 'this category'}". This action cannot be undone.`
        }
        details={
          deleteTarget?.type === 'category'
            ? (() => {
                const count = (deleteTarget.category?.skills || []).length;
                return `Cascade impact: ${count} nested ${
                  count === 1 ? 'skill' : 'skills'
                } in this category will also be permanently deleted.`;
              })()
            : undefined
        }
        confirmLabel={
          deleteTarget?.type === 'category' ? 'Delete Category' : 'Delete Skill'
        }
        cancelLabel="Cancel"
        loading={saving}
        loadingLabel="Deleting..."
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingAction)}
        variant="warning"
        title={pendingAction?.title}
        description={pendingAction?.description}
        confirmLabel={pendingAction?.confirmLabel}
        cancelLabel="Stay Here"
        onConfirm={() => {
          const action = pendingAction?.action;
          setPendingAction(null);
          action?.();
        }}
        onCancel={() => setPendingAction(null)}
      />
    </>
  );
}
