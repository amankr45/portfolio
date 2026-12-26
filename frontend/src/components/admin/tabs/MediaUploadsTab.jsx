import React, { useEffect, useState } from 'react';
import { Copy, FileText, Loader2, Trash2 } from 'lucide-react';
import {
  deleteUploadedFile,
  getUploadedFiles,
  resolveAssetUrl,
} from '../../../api';
import FileUploadDropzone from '../FileUploadDropzone';
import InlineErrorBanner from '../InlineErrorBanner';
import { MediaGridSkeleton } from '../AdminSkeletons';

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
  const [loadError, setLoadError] = useState(null);
  const [deletingPaths, setDeletingPaths] = useState({});

  const loadFiles = async (targetFolder = folder) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await getUploadedFiles(targetFolder);
      setFiles(res.data || []);
    } catch (err) {
      const message = err?.message || 'Failed to load uploaded files.';
      setLoadError(message);
      notify(message, 'error');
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

  const handleDelete = async (filePath) => {
    if (deletingPaths[filePath]) return;
    setDeletingPaths((prev) => ({ ...prev, [filePath]: true }));
    try {
      await deleteUploadedFile(filePath);
      notify('File deleted.');
      await loadFiles(folder);
    } catch (err) {
      notify(err?.message || 'Failed to delete file.', 'error');
    } finally {
      setDeletingPaths((prev) => {
        const next = { ...prev };
        delete next[filePath];
        return next;
      });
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
            <MediaGridSkeleton />
          ) : loadError ? (
            <InlineErrorBanner
              title="Failed to load uploaded files"
              message={loadError}
              onRetry={() => loadFiles(folder)}
              retrying={loading}
            />
          ) : files.length === 0 ? (
            <div className="cms-empty-state">
              No uploaded assets in <strong>{folder}</strong> yet.
            </div>
          ) : (
            <div className="cms-media-grid">
              {files.map((item) => {
                const fullUrl = resolveAssetUrl(item.file_url);
                const isImage = (item.content_type || '').startsWith('image/');
                const isDeleting = Boolean(deletingPaths[item.file_path]);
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
                          disabled={isDeleting}
                        >
                          <Copy size={13} />
                          <span>Copy URL</span>
                        </button>
                        <button
                          type="button"
                          className="cms-btn cms-btn-danger-ghost cms-btn-sm"
                          onClick={() => handleDelete(item.file_path)}
                          disabled={isDeleting}
                          aria-busy={isDeleting}
                          aria-label={
                            isDeleting
                              ? `Deleting ${item.filename}`
                              : `Delete ${item.filename}`
                          }
                        >
                          {isDeleting ? (
                            <Loader2 size={14} className="cms-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 size={14} aria-hidden="true" />
                          )}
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
    </main>
  );
}
