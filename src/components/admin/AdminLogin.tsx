import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';

interface AdminLoginProps {
  onExit: () => void;
}

const AdminLogin = ({ onExit }: AdminLoginProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setSubmitting(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError(signInError.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-shell admin-auth-shell">
      <div className="admin-auth-card">
        <div className="admin-auth-header">
          <span className="admin-badge">Owner Access</span>
          <h1>Portfolio Admin &amp; AI Agent</h1>
          <p>
            Sign in with your Supabase owner credentials to add achievements, certificates,
            projects, and skills.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="admin-form">
          <label className="admin-field">
            <span>Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>

          <label className="admin-field">
            <span>Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </label>

          {error && <div className="admin-alert admin-alert--error">{error}</div>}

          <button type="submit" className="admin-btn admin-btn--primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="admin-auth-footer">
          <button type="button" className="admin-btn admin-btn--ghost" onClick={onExit}>
            &larr; Back to Portfolio
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
