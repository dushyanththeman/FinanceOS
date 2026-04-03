import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import RoleBadge from './RoleBadge';
import styles from './Sidebar.module.css';

function initials(name) {
  if (!name) return '?';
  const p = name.trim().split(/\s+/);
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

const IconDash = () => (
  <svg className={styles.ico} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M4 4h7v7H4V4zm9 0h7v4h-7V4zm0 6h7v10h-7V10zM4 13h7v7H4v-7z" />
  </svg>
);
const IconList = () => (
  <svg className={styles.ico} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M8 6h13M8 12h13M8 18h13M4 6h.01M4 12h.01M4 18h.01" />
  </svg>
);
const IconUser = () => (
  <svg className={styles.ico} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);
const IconUsers = () => (
  <svg className={styles.ico} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);
const IconOut = () => (
  <svg className={styles.ico} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <span className={styles.logo}>
          <span className={styles.logoFinance}>FINANCE</span>
          <span className={styles.logoOS}>OS</span>
        </span>
      </div>

      <div className={styles.profile}>
        <div className={styles.avatar} aria-hidden>
          {initials(user?.name)}
        </div>
        <div className={styles.profileText}>
          <span className={styles.name}>{user?.name}</span>
          <RoleBadge role={user?.role} />
        </div>
      </div>

      <nav className={styles.nav}>
        <NavLink to="/dashboard" className={({ isActive }) => (isActive ? styles.active : styles.link)}>
          <IconDash />
          Dashboard
        </NavLink>
        <NavLink to="/records" className={({ isActive }) => (isActive ? styles.active : styles.link)}>
          <IconList />
          Records
        </NavLink>
        <NavLink to="/profile" className={({ isActive }) => (isActive ? styles.active : styles.link)}>
          <IconUser />
          My Profile
        </NavLink>
        {user?.role === 'ADMIN' && (
          <NavLink to="/users" className={({ isActive }) => (isActive ? styles.active : styles.link)}>
            <IconUsers />
            Users
          </NavLink>
        )}
      </nav>

      <div className={styles.footer}>
        <button type="button" className={styles.signOut} onClick={handleLogout}>
          <IconOut />
          Sign out
        </button>
      </div>
    </aside>
  );
}
