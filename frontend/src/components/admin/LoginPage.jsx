import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from '../../utils/router';
import { AlertCircle, ArrowLeft, Lock, Terminal } from 'lucide-react';
import { loginAdmin } from '../../api';
import CmsField from './CmsField';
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
    <main className="cms-login-page">
      <div className="cms-login-card">
        <div className="cms-login-header">
          <div className="cms-brand-row">
            <span className="cms-brand-dot" aria-hidden="true" />
            <h1 className="cms-brand-title">AMAN.DEV CMS</h1>
          </div>
          <div className="cms-login-subtitle">Owner Authentication // /login</div>
        </div>

        <form className="cms-login-form" onSubmit={handleSubmit}>
          {error && (
            <div className="cms-login-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <CmsField label="Username">
            <input
              className="cms-input mono"
              type="text"
              autoComplete="username"
              placeholder="admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </CmsField>

          <CmsField label="Password">
            <input
              className="cms-input mono"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </CmsField>

          <button
            type="submit"
            className="cms-btn cms-btn-primary"
            disabled={submitting}
          >
            <Lock size={15} aria-hidden="true" />
            <span>{submitting ? 'Authenticating...' : 'Sign In to CMS'}</span>
          </button>

          <div className="cms-login-footer">
            <Link to="/" className="cms-login-back">
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to Portfolio</span>
            </Link>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Terminal size={13} aria-hidden="true" />
              JWT_AUTH
            </span>
          </div>
        </form>
      </div>
    </main>
  );
}
