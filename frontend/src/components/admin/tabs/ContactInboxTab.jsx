import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Mail,
  Search,
  Trash2,
} from 'lucide-react';
import { deleteContact, getContacts, updateContact } from '../../../api';
import InlineErrorBanner from '../InlineErrorBanner';
import { ListRowSkeletons } from '../AdminSkeletons';

const PAGE_SIZE = 50;

const statusClass = (status) => {
  if (status === 'unread') return 'primary';
  if (status === 'read') return 'secondary';
  return 'muted';
};

export default function ContactInboxTab({ notify, onUnreadChange }) {
  const [contacts, setContacts] = useState([]);
  const [total, setTotal] = useState(0);
  const [unread, setUnread] = useState(0);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [mobileView, setMobileView] = useState('list');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadContacts = useCallback(
    async (targetOffset = offset, targetStatus = statusFilter) => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await getContacts({
          limit: PAGE_SIZE,
          offset: targetOffset,
          status: targetStatus || undefined,
        });
        const payload = res.data || {};
        const list = Array.isArray(payload.items) ? payload.items : [];
        const serverTotal = typeof payload.total === 'number' ? payload.total : list.length;
        const serverUnread = typeof payload.unread === 'number' ? payload.unread : 0;
        const serverHasMore = Boolean(payload.has_more);

        setContacts(list);
        setTotal(serverTotal);
        setUnread(serverUnread);
        setHasMore(serverHasMore);
        setOffset(targetOffset);

        if (onUnreadChange) {
          onUnreadChange(serverUnread);
        }

        if (list.length === 0) {
          setSelectedId(null);
          setMobileView('list');
        } else {
          setSelectedId((prevSelected) => {
            const exists = list.find((c) => c.id === prevSelected);
            return exists ? exists.id : list[0].id;
          });
        }
      } catch (err) {
        const message = err?.message || 'Failed to load contact inbox.';
        setLoadError(message);
        notify(message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [notify, offset, onUnreadChange, statusFilter]
  );

  useEffect(() => {
    loadContacts(0, '');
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

  const handleStatusFilterChange = (nextStatus) => {
    setStatusFilter(nextStatus);
    loadContacts(0, nextStatus);
  };

  const handlePreviousPage = () => {
    if (offset === 0 || loading || busy) return;
    loadContacts(Math.max(0, offset - PAGE_SIZE), statusFilter);
  };

  const handleNextPage = () => {
    if (!hasMore || loading || busy) return;
    loadContacts(offset + PAGE_SIZE, statusFilter);
  };

  const handleStatusChange = async (statusValue) => {
    if (!active) return;
    setBusy(true);
    try {
      const res = await updateContact(active.id, { status: statusValue });
      const updated = res.data || { ...active, status: statusValue };
      const prevStatus = active.status || 'unread';
      const nextStatus = updated.status || statusValue;

      let nextUnread = unread;
      if (prevStatus === 'unread' && nextStatus !== 'unread') {
        nextUnread = Math.max(0, unread - 1);
      } else if (prevStatus !== 'unread' && nextStatus === 'unread') {
        nextUnread = unread + 1;
      }

      setUnread(nextUnread);
      if (onUnreadChange) {
        onUnreadChange(nextUnread);
      }

      if (statusFilter && nextStatus !== statusFilter) {
        const remaining = contacts.filter((c) => c.id !== active.id);
        const nextTotal = Math.max(0, total - 1);
        if (remaining.length === 0 && offset > 0) {
          const targetOffset =
            nextTotal > offset ? offset : Math.max(0, offset - PAGE_SIZE);
          await loadContacts(targetOffset, statusFilter);
        } else {
          setContacts(remaining);
          setTotal(nextTotal);
          setHasMore(offset + remaining.length < nextTotal);
          setSelectedId(remaining.length > 0 ? remaining[0].id : null);
          if (remaining.length === 0) {
            setMobileView('list');
          }
        }
      } else {
        setContacts((prev) =>
          prev.map((item) => (item.id === active.id ? updated : item))
        );
      }

      notify(`Message marked as ${nextStatus}.`);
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
      const wasUnread = (active.status || 'unread') === 'unread';
      const nextUnread = wasUnread ? Math.max(0, unread - 1) : unread;
      const nextTotal = Math.max(0, total - 1);
      const remaining = contacts.filter((c) => c.id !== active.id);

      setUnread(nextUnread);
      if (onUnreadChange) {
        onUnreadChange(nextUnread);
      }

      notify('Message deleted.');

      if (remaining.length === 0 && offset > 0) {
        const targetOffset =
          nextTotal > offset ? offset : Math.max(0, offset - PAGE_SIZE);
        await loadContacts(targetOffset, statusFilter);
      } else {
        setContacts(remaining);
        setTotal(nextTotal);
        setHasMore(offset + remaining.length < nextTotal);
        setSelectedId(remaining.length > 0 ? remaining[0].id : null);
        if (remaining.length === 0) {
          setMobileView('list');
        }
      }
    } catch (err) {
      notify(err?.message || 'Failed to delete message.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const rangeStart = total === 0 || contacts.length === 0 ? 0 : offset + 1;
  const rangeEnd = total === 0 ? 0 : offset + contacts.length;

  return (
    <>
      <section className={`cms-list-pane ${mobileView === 'editor' ? 'cms-mobile-hidden' : ''}`}>
        <div className="cms-list-header">
          <div className="cms-list-header-row">
            <h1 className="cms-pane-title">Contact Inbox</h1>
            <span className="cms-code-badge">{total} TOTAL</span>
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
          <select
            aria-label="Filter messages by status"
            className="cms-select cms-filter-select"
            value={statusFilter}
            onChange={(e) => handleStatusFilterChange(e.target.value)}
            disabled={loading || busy}
          >
            <option value="">All statuses</option>
            <option value="unread">Unread</option>
            <option value="read">Read</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="cms-list-body">
          {loading ? (
            <ListRowSkeletons label="Loading contact inbox..." />
          ) : loadError ? (
            <InlineErrorBanner
              title="Failed to load contact inbox"
              message={loadError}
              onRetry={() => loadContacts(offset, statusFilter)}
              retrying={loading}
            />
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
                onClick={() => {
                  setSelectedId(item.id);
                  setMobileView('editor');
                }}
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

        <footer className="cms-list-footer" aria-label="Contact inbox pagination">
          <span className="cms-pagination-meta">
            {total > 0 ? `${rangeStart}–${rangeEnd} of ${total}` : '0 of 0'}
          </span>
          <div className="cms-pagination-actions">
            <button
              type="button"
              className="cms-btn cms-btn-secondary cms-btn-sm"
              onClick={handlePreviousPage}
              disabled={loading || busy || offset === 0}
            >
              <ChevronLeft size={14} />
              <span>Previous</span>
            </button>
            <button
              type="button"
              className="cms-btn cms-btn-secondary cms-btn-sm"
              onClick={handleNextPage}
              disabled={loading || busy || !hasMore}
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </footer>
      </section>

      <main className={`cms-editor-pane ${mobileView === 'list' ? 'cms-mobile-hidden' : ''}`}>
        {!active ? (
          <div className="cms-empty-state">
            <Mail size={28} />
            <span>Select a message to inspect or triage.</span>
            <button
              type="button"
              className="cms-btn cms-btn-secondary cms-btn-sm cms-mobile-back-btn"
              onClick={() => setMobileView('list')}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to list</span>
            </button>
          </div>
        ) : (
          <>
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
                <h2 className="cms-pane-title">{active.subject}</h2>
                <span className={`cms-status-pill ${statusClass(active.status)}`}>
                  {active.status || 'unread'}
                </span>
              </div>
              <button
                type="button"
                className="cms-btn cms-btn-danger-ghost cms-btn-sm"
                onClick={handleDelete}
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
    </>
  );
}
