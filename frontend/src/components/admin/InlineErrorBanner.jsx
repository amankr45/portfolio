import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function InlineErrorBanner({
  title = 'Unable to load data',
  message,
  onRetry,
  retrying = false,
}) {
  return (
    <div className="cms-error-banner" role="alert">
      <div className="cms-error-banner-head">
        <AlertCircle size={18} className="cms-error-banner-icon" aria-hidden="true" />
        <div className="cms-error-banner-copy">
          <div className="cms-error-banner-title">{title}</div>
          <p className="cms-error-banner-message">
            {message || 'Something went wrong while fetching data. Please try again.'}
          </p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          className="cms-btn cms-btn-secondary cms-btn-sm cms-error-retry-btn"
          onClick={onRetry}
          disabled={retrying}
        >
          <RefreshCw size={13} className={retrying ? 'cms-spin' : ''} aria-hidden="true" />
          <span>{retrying ? 'Retrying...' : 'Retry'}</span>
        </button>
      )}
    </div>
  );
}
