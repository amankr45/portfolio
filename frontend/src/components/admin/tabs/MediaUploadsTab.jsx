import React, { useEffect, useState } from 'react';
import { Copy, FileText, Trash2 } from 'lucide-react';
import {
  deleteUploadedFile,
  getUploadedFiles,
  resolveAssetUrl,
} from '../../../api';
import FileUploadDropzone from '../FileUploadDropzone';
import ConfirmDialog from '../ConfirmDialog';

const FOLDERS = [
  'projects',
  'resumes',
  'profile',
  'certificates',
  'companies',
  'education',
  'achievements',
  'temp',
];

export default function MediaUploadsTab({ notify }) {
  const [folder, setFolder] = useState('projects');
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadFiles = async (targetFolder = folder) => {
    setLoading(true);
    try {
      const res = await getUploadedFiles(targetFolder);
      setFiles(res.data || []);
    } catch (err) {
      notify(err?.message || 'Failed to load uploaded files.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFiles(folder);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder]);

  const handleCopy = async (fileUrl) => {
    const full = resolveAssetUrl(fileUrl);
    try {
      await navigator.clipboard.writeText(full);
      notify('Asset URL copied to clipboard.');
    } catch {
      notify(full);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteUploadedFile(pendingDelete.file_path);
      notify('File deleted.');
      setPendingDelete(null);
      await loadFiles(folder);
    } catch (err) {
      notify(err?.message || 'Failed to delete file.', 'error');
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="cms-editor-pane">
      <div className="cms-editor-header">
        <div className="cms-editor-title-group">
          <h2 className="cms-pane-title">Media Uploads</h2>
          <span className="cms-code-badge">POST /upload?folder={folder}</span>
        </div>
        <select
          className="cms-select mono accent-text"
          style={{ width: 180 }}
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
          aria-label="Upload folder"
        >
          {FOLDERS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>

      <div className="cms-editor-scroll">
        <div className="cms-form-container" style={{ maxWidth: 960 }}>
          <FileUploadDropzone
            label={`Upload to ${folder}`}
            folder={folder}
            accept="image/png,image/jpeg,image/webp,application/pdf"
            buttonText="Upload File"
            isPdf={folder === 'resumes'}
            onUploaded={() => {
              notify(`File uploaded to ${folder}.`);
              loadFiles(folder);
            }}
            onError={(msg) => notify(msg, 'error')}
          />

          {loading ? (
            <div className="cms-empty-state">Loading files...</div>
          ) : files.length === 0 ? (
            <div className="cms-empty-state">
              No uploaded assets in <strong>{folder}</strong> yet.
            </div>
          ) : (
            <div className="cms-media-grid">
              {files.map((item) => {
                const fullUrl = resolveAssetUrl(item.file_url);
                const isImage = (item.content_type || '').startsWith('image/');
                return (
                  <div key={item.file_path} className="cms-media-card">
                    <div className="cms-media-preview">
                      {isImage ? (
                        <img src={fullUrl} alt={item.filename} />
                      ) : (
                        <FileText size={32} />
                      )}
                    </div>
                    <div className="cms-media-body">
                      <span className="cms-media-name" title={item.filename}>
                        {item.filename}
                      </span>
                      <div className="cms-media-meta">
                        <span>{item.folder}</span>
                        <span>{Math.max(1, Math.round(item.file_size / 1024))} KB</span>
                      </div>
                      <div className="cms-media-actions">
                        <button
                          type="button"
                          className="cms-btn cms-btn-secondary cms-btn-sm"
                          style={{ flex: 1 }}
                          onClick={() => handleCopy(item.file_url)}
                        >
                          <Copy size={13} />
                          <span>Copy URL</span>
                        </button>
                        <button
                          type="button"
                          className="cms-btn cms-btn-danger-ghost cms-btn-sm"
                          onClick={() => setPendingDelete(item)}
                          disabled={deleting}
                          aria-label={`Delete ${item.filename}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        variant="danger"
        title={`Delete "${pendingDelete?.filename || 'file'}"?`}
        description={`This will permanently remove "${pendingDelete?.filename}" from the "${pendingDelete?.folder || folder}" folder on disk.`}
        details="Deleting this file removes it from disk permanently and may break live portfolio images, logos, or resume links if it is still referenced."
        confirmLabel="Delete File"
        cancelLabel="Cancel"
        loading={deleting}
        loadingLabel="Deleting..."
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </main>
  );
}
