import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { seedInitialPortfolioData } from '../../lib/portfolioApi';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import AdminAgentChat from './AdminAgentChat';
import AdminContentManager from './AdminContentManager';
import AdminLogin from './AdminLogin';

interface AdminAppProps {
  onExit: () => void;
}

type AdminTab = 'agent' | 'manage';

const AdminApp = ({ onExit }: AdminAppProps) => {
  const { dbCounts, refresh } = usePortfolioData();

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [checkingRole, setCheckingRole] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('agent');
  const [seeding, setSeeding] = useState<boolean>(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);
  const [seedError, setSeedError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    const verifyAdmin = async (nextSession: Session | null) => {
      if (!active) return;
      setSession(nextSession);

      if (!nextSession) {
        setIsAdmin(false);
        setAuthLoading(false);
        return;
      }

      setCheckingRole(true);
      const { data, error } = await supabase!
        .from('admin_users')
        .select('user_id')
        .eq('user_id', nextSession.user.id)
        .maybeSingle();

      if (!active) return;
      setIsAdmin(!error && Boolean(data));
      setCheckingRole(false);
      setAuthLoading(false);
    };

    supabase.auth.getSession().then(({ data }) => {
      verifyAdmin(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      verifyAdmin(nextSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  const handleSeed = async () => {
    setSeedError(null);
    setSeedMessage(null);
    setSeeding(true);
    try {
      const counts = await seedInitialPortfolioData();
      setSeedMessage(
        `Seeded Supabase: ${counts.achievements} achievements, ${counts.projects} projects, ${counts.certificates} certificates, ${counts.skills} skills.`
      );
    } catch (err) {
      setSeedError(err instanceof Error ? err.message : 'Failed to seed initial data.');
    } finally {
      await refresh();
      setSeeding(false);
    }
  };

  if (!isSupabaseConfigured || !supabase) {
    return (
      <div className="admin-shell admin-auth-shell">
        <div className="admin-auth-card">
          <span className="admin-badge">Setup Required</span>
          <h1>Supabase Not Configured</h1>
          <p>
            To enable the Admin Panel &amp; Gemini AI Agent, add your Supabase project credentials
            to <code>.env</code> (and GitHub Repository Secrets for production):
          </p>
          <pre className="admin-code-block">
            {`VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co\nVITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY`}
          </pre>
          <p className="admin-muted">
            See <code>supabase/README.md</code> for database migration and Edge Function deployment
            steps.
          </p>
          <button type="button" className="admin-btn admin-btn--primary" onClick={onExit}>
            &larr; Back to Portfolio
          </button>
        </div>
      </div>
    );
  }

  if (authLoading || checkingRole) {
    return (
      <div className="admin-shell admin-auth-shell">
        <div className="admin-loading">Checking admin session...</div>
      </div>
    );
  }

  if (!session) {
    return <AdminLogin onExit={onExit} />;
  }

  if (!isAdmin) {
    return (
      <div className="admin-shell admin-auth-shell">
        <div className="admin-auth-card">
          <span className="admin-badge">Access Denied</span>
          <h1>Not Authorized as Admin</h1>
          <p>
            Signed in as <strong>{session.user.email}</strong>, but this user is not listed in{' '}
            <code>public.admin_users</code>.
          </p>
          <p className="admin-muted">
            If this is your owner account, run this in Supabase SQL Editor:
          </p>
          <pre className="admin-code-block">
            {`INSERT INTO public.admin_users (user_id)\nVALUES ('${session.user.id}');`}
          </pre>
          <div className="admin-actions-row">
            <button type="button" className="admin-btn admin-btn--primary" onClick={handleSignOut}>
              Sign Out
            </button>
            <button type="button" className="admin-btn admin-btn--ghost" onClick={onExit}>
              &larr; Back to Portfolio
            </button>
          </div>
        </div>
      </div>
    );
  }

  const hasEmptyTables =
    dbCounts.achievements === 0 ||
    dbCounts.projects === 0 ||
    dbCounts.certificates === 0 ||
    dbCounts.skills === 0;

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-brand">
          <span className="admin-badge">CMS + AI Agent</span>
          <h1>Portfolio Admin</h1>
        </div>

        <nav className="admin-tabs" aria-label="Admin sections">
          <button
            type="button"
            className={`admin-tab ${activeTab === 'agent' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('agent')}
          >
            AI Agent
          </button>
          <button
            type="button"
            className={`admin-tab ${activeTab === 'manage' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('manage')}
          >
            Manage Content
          </button>
        </nav>

        <div className="admin-topbar-actions">
          <button type="button" className="admin-btn admin-btn--ghost" onClick={onExit}>
            View Portfolio
          </button>
          <button type="button" className="admin-btn admin-btn--ghost" onClick={handleSignOut}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="admin-main">
        {hasEmptyTables && (
          <div className="admin-seed-banner">
            <div>
              <strong>Initial Data Migration Available</strong>
              <p>
                One or more Supabase tables are still empty (Achievements: {dbCounts.achievements},
                Projects: {dbCounts.projects}, Certificates: {dbCounts.certificates}, Skills:{' '}
                {dbCounts.skills}). Seed existing portfolio data in one click so you can manage and
                update everything live.
              </p>
            </div>
            <button
              type="button"
              className="admin-btn admin-btn--primary"
              onClick={handleSeed}
              disabled={seeding}
            >
              {seeding ? 'Seeding...' : 'Seed Initial Data to Supabase'}
            </button>
          </div>
        )}

        {seedError && <div className="admin-alert admin-alert--error">{seedError}</div>}
        {seedMessage && <div className="admin-alert admin-alert--success">{seedMessage}</div>}

        {activeTab === 'agent' ? <AdminAgentChat /> : <AdminContentManager />}
      </main>
    </div>
  );
};

export default AdminApp;
