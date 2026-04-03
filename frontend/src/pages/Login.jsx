import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import styles from './Login.module.css';

export default function Login() {
  const roleDefs = {
    ADMIN: {
      email: 'admin@finance.dev',
      password: 'Admin@123',
      desc: 'Full access — manage users, records, dashboard analytics, and system settings.',
    },
    ANALYST: {
      email: 'analyst@finance.dev',
      password: 'Analyst@123',
      desc: 'Can create and edit records, view dashboard analytics and AI summaries. Cannot delete or manage users.',
    },
    VIEWER: {
      email: 'viewer@finance.dev',
      password: 'Viewer@123',
      desc: 'Read-only access to financial records. Cannot create, edit, or delete data.',
    },
  };

  const [role, setRole] = useState('ADMIN');
  const [email, setEmail] = useState(roleDefs.ADMIN.email);
  const [password, setPassword] = useState(roleDefs.ADMIN.password);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const def = roleDefs[role] || roleDefs.ADMIN;
    setEmail(def.email);
    setPassword(def.password);
  }, [role]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      showToast('Signed in successfully', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showToast(err.response?.data?.error || err.message || 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const roleDesc = roleDefs[role]?.desc || roleDefs.ADMIN.desc;

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.logo}>
          <span className={styles.logoFinance}>FINANCE</span>
          <span className={styles.logoOS}>OS</span>
        </h1>
        <p className={styles.sub}>Sign in to your workspace</p>

        <div className={styles.evaluationBox} role="note" aria-label="Evaluation notice">
          <div className={styles.evaluationTitle}>EVALUATION BUILD</div>
          <div className={styles.evaluationBody}>
            This application is submitted for assessment purposes. Three roles are available to demonstrate
            role-based access control. Use the tabs below to switch between roles and sign in with the pre-filled
            credentials.
          </div>
        </div>

        <div className={styles.roleTabs} role="tablist" aria-label="Role selection">
          {['ADMIN', 'ANALYST', 'VIEWER'].map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={role === r}
              className={`${styles.roleTab} ${role === r ? styles.roleTabActive : ''}`}
              onClick={() => setRole(r)}
            >
              {r === 'ANALYST' ? 'Analyst' : r === 'VIEWER' ? 'Viewer' : 'Admin'}
            </button>
          ))}
        </div>

        <div className={styles.roleDesc}>{roleDesc}</div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.field}>
            <span className={styles.label}>EMAIL</span>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={styles.input}
              required
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>PASSWORD</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={styles.input}
              required
            />
          </label>
          <button type="submit" className={styles.submit} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>

      <div className={styles.hintBox} aria-label="Test credentials">
        <div className={styles.hintTitle}>TEST CREDENTIALS</div>
        <div className={styles.hintRow}>
          <span className={styles.hintEmail}>admin@finance.dev</span>
          <span className={styles.hintSep}> / </span>
          <span className={styles.hintPassword}>Admin@123</span>
        </div>
        <div className={styles.hintRow}>
          <span className={styles.hintEmail}>analyst@finance.dev</span>
          <span className={styles.hintSep}> / </span>
          <span className={styles.hintPassword}>Analyst@123</span>
        </div>
        <div className={styles.hintRow}>
          <span className={styles.hintEmail}>viewer@finance.dev</span>
          <span className={styles.hintSep}> / </span>
          <span className={styles.hintPassword}>Viewer@123</span>
        </div>
      </div>
    </div>
  );
}
