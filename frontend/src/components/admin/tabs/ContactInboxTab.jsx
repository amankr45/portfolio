import React, { useEffect, useMemo, useState } from 'react';
import { Archive, CheckCircle2, Mail, Search, Trash2 } from 'lucide-react';
import { deleteContact, getContacts, updateContact } from '../../../api';
import ConfirmDialog from '../ConfirmDialog';

const statusClass = (status) => {
  if (status === 'unread') return 'primary';
  if (status === 'read') return 'secondary';
  return 'muted';
};

export default function ContactInboxTab({ notify, onUnreadChange }) {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const loadContacts = async () => {
    setLoading(true);
    try {
      const res = await getContacts();
      const list = res.data || [];
      setContacts(list);
      if (onUnreadChange) {
        onUnreadChange(list.filter((c) => c.status === 'unread').length);
      }
      if (list.length > 0) {
        const exists = list.find((c) => c.id === selectedId);
        setSelectedId(exists ? exists.id : list[0].id);
      } else {
        setSelectedId(null);
      }
    } catch (err) {
      notify(err?.message || 'Failed to load contact inbox.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContacts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.message.toLowerCase().includes(q)
    );
  }, [contacts, search]);

  const active = contacts.find((c) => c.id === selectedId);

  const handleStatusChange = async (statusValue) => {
    if (!active) return;
    setBusy(true);
    try {
      await updateContact(active.id, { status: statusValue });
      notify(`Message marked as ${statusValue}.`);
      await loadContacts();
    } catch (err) {
      notify(err?.message || 'Failed to update message status.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!active) return;
    setBusy(true);
    try {
      await deleteContact(active.id);
      notify('Message deleted.');
      setConfirmDeleteOpen(false);
      setSelectedId(null);
      await loadContacts();
    } catch (err) {
      notify(err?.message || 'Failed to delete message.', 'error');
      setConfirmDeleteOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="cms-list-pane">
        <div className="cms-list-header">
          <div className="cms-list-header-row">
            <h1 className="cms-pane-title">Contact Inbox</h1>
            <span className="cms-code-badge">{contacts.length} TOTAL</span>
          </div>
          <div className="cms-search-wrap">
            <Search size={15} className="cms-search-icon" />
            <input
              type="text"
              className="cms-search-input"
              placeholder="Search messages..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="cms-list-body">
          {loading ? (
            <div className="cms-empty-state">Loading inbox...</div>
          ) : filtered.length === 0 ? (
            <div className="cms-empty-state">No contact messages yet.</div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`cms-list-row ${
                  selectedId === item.id ? 'selected' : ''
                }`}
                onClick={() => setSelectedId(item.id)}
              >
                <span className="cms-row-title">{item.subject}</span>
                <div className="cms-row-meta">
                  <span className="cms-row-code">{item.name}</span>
                  <span className={`cms-status-pill ${statusClass(item.status)}`}>
                    {item.status || 'unread'}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      <main className="cms-editor-pane">
        {!active ? (
          <div className="cms-empty-state">
            <Mail size={28} />
            <span>Select a message to inspect or triage.</span>
          </div>
        ) : (
          <>
            <div className="cms-editor-header">
              <div className="cms-editor-title-group">
                <h2 className="cms-pane-title">{active.subject}</h2>
                <span className={`cms-status-pill ${statusClass(active.status)}`}>
                  {active.status || 'unread'}
                </span>
              </div>
              <button
                type="button"
                className="cms-btn cms-btn-danger-ghost cms-btn-sm"
                onClick={() => setConfirmDeleteOpen(true)}
                disabled={busy}
              >
                <Trash2 size={15} />
                <span>Delete</span>
              </button>
            </div>

            <div className="cms-editor-scroll">
              <div className="cms-form-container">
                <div className="cms-message-card">
                  <div className="cms-grid-12">
                    <div className="cms-col-6 cms-field">
                      <span className="cms-label">Sender</span>
                      <span>{active.name}</span>
                    </div>
                    <div className="cms-col-6 cms-field">
                      <span className="cms-label">Email</span>
                      <a
                        href={`mailto:${active.email}`}
                        style={{ color: 'var(--cms-primary)', textDecoration: 'none' }}
                      >
                        {active.email}
                      </a>
                    </div>
                  </div>
                  <div className="cms-field">
                    <span className="cms-label">Received</span>
                    <span className="cms-row-code">
                      {active.created_at
                        ? new Date(active.created_at).toLocaleString()
                        : '—'}
                    </span>
                  </div>
                  <div className="cms-field">
                    <span className="cms-label">Message</span>
                    <div className="cms-message-body">{active.message}</div>
                  </div>
                </div>
              </div>
            </div>

            <footer className="cms-editor-footer">
              <div className="cms-footer-actions">
                <button
                  type="button"
                  className="cms-btn cms-btn-secondary"
                  disabled={busy || active.status === 'unread'}
                  onClick={() => handleStatusChange('unread')}
                >
                  <Mail size={14} />
                  <span>Mark Unread</span>
                </button>
                <button
                  type="button"
                  className="cms-btn cms-btn-secondary"
                  disabled={busy || active.status === 'archived'}
                  onClick={() => handleStatusChange('archived')}
                >
                  <Archive size={14} />
                  <span>Archive</span>
                </button>
                <button
                  type="button"
                  className="cms-btn cms-btn-primary"
                  disabled={busy || active.status === 'read'}
                  onClick={() => handleStatusChange('read')}
                >
                  <CheckCircle2 size={14} />
                  <span>Mark as Read</span>
                </button>
              </div>
            </footer>
          </>
        )}
      </main>

      <ConfirmDialog
        open={confirmDeleteOpen && Boolean(active)}
        variant="danger"
        title={`Delete message "${active?.subject || 'Untitled'}"?`}
        description={`This will permanently delete the contact message from ${active?.name || 'this sender'}${active?.email ? ` (${active.email})` : ''}. This action cannot be undone.`}
        confirmLabel="Delete Message"
        cancelLabel="Cancel"
        loading={busy}
        loadingLabel="Deleting..."
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </>
  );
}
