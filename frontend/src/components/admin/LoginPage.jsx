import React, { useState } from 'react';
import { useLocation, useNavigate } from '../../utils/router';
import { AlertCircle, ArrowLeft, Lock, Terminal } from 'lucide-react';
import { loginAdmin } from '../../api';
import AccessibleLink from '../AccessibleLink';
import DecorativeIcon from '../DecorativeIcon';
import '../../styles/Admin.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/admin';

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
      localStorage.setItem('auth_token', token);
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
          {error && (
            <div className="cms-login-error" role="alert">
              <DecorativeIcon icon={AlertCircle} size={16} />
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
            <DecorativeIcon icon={Lock} size={15} />
            <span>{submitting ? 'Authenticating...' : 'Sign In to CMS'}</span>
          </button>

          <div className="cms-login-footer">
            <AccessibleLink to="/" icon={<ArrowLeft size={14} />} className="cms-login-back">
              <span>Back to Portfolio</span>
            </AccessibleLink>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <DecorativeIcon icon={Terminal} size={13} />
              JWT_AUTH
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
