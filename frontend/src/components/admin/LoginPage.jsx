import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from '../../utils/router';
import { AlertCircle, ArrowLeft, Clock, Lock, Terminal } from 'lucide-react';
import { loginAdmin } from '../../api';
import { getSafeAdminReturnPath, setAuthToken } from '../../utils/auth';
import '../../styles/Admin.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = getSafeAdminReturnPath(location.state?.from);
  const isSessionExpired = location.state?.reason === 'expired';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const response = await loginAdmin({
        username: username.trim(),
        password,
      });
      const token = response.data?.access_token;
      if (!token) {
        throw new Error('Missing access token in response.');
      }
      setAuthToken(token);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.message || 'Invalid username or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cms-login-page">
      <div className="cms-login-card">
        <div className="cms-login-header">
          <div className="cms-brand-row">
            <span className="cms-brand-dot" />
            <span className="cms-brand-title">AMAN.DEV CMS</span>
          </div>
          <div className="cms-login-subtitle">Owner Authentication // /login</div>
        </div>

        <form className="cms-login-form" onSubmit={handleSubmit}>
          {isSessionExpired && (
            <div className="cms-login-notice" role="status" aria-live="polite">
              <Clock size={16} aria-hidden="true" />
              <span>Your session has expired. Please sign in again to continue.</span>
            </div>
          )}

          {error && (
            <div className="cms-login-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="cms-field">
            <label className="cms-label" htmlFor="cms-username">
              Username
            </label>
            <input
              id="cms-username"
              className="cms-input mono"
              type="text"
              autoComplete="username"
              placeholder="admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="cms-field">
            <label className="cms-label" htmlFor="cms-password">
              Password
            </label>
            <input
              id="cms-password"
              className="cms-input mono"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="cms-btn cms-btn-primary"
            disabled={submitting}
          >
            <Lock size={15} />
            <span>{submitting ? 'Authenticating...' : 'Sign In to CMS'}</span>
          </button>

          <div className="cms-login-footer">
            <Link to="/" className="cms-login-back">
              <ArrowLeft size={14} />
              <span>Back to Portfolio</span>
            </Link>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Terminal size={13} />
              JWT_AUTH
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
