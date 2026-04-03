import { useEffect, useState } from 'react';
import { auth } from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import Topbar from '../components/Topbar';
import RoleBadge from '../components/RoleBadge';
import styles from './Profile.module.css';

function initials(name) {
  if (!name) return '?';
  const p = name.trim().split(/\s+/);
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

function roleBg(role) {
  if (role === 'ADMIN') return styles.avatarAdmin;
  if (role === 'ANALYST') return styles.avatarAnalyst;
  return styles.avatarViewer;
}

const PERMS = [
  { key: 'viewRecords', label: 'View records' },
  { key: 'dashboard', label: 'View dashboard' },
  { key: 'createRecords', label: 'Create records' },
  { key: 'editRecords', label: 'Edit records' },
  { key: 'deleteRecords', label: 'Delete records (soft)' },
  { key: 'manageUsers', label: 'Manage users' },
];

function permissionsForRole(role) {
  const v = {
    VIEWER: {
      viewRecords: true,
      dashboard: false,
      createRecords: false,
      editRecords: false,
      deleteRecords: false,
      manageUsers: false,
    },
    ANALYST: {
      viewRecords: true,
      dashboard: true,
      createRecords: true,
      editRecords: true,
      deleteRecords: false,
      manageUsers: false,
    },
    ADMIN: {
      viewRecords: true,
      dashboard: true,
      createRecords: true,
      editRecords: true,
      deleteRecords: true,
      manageUsers: true,
    },
  };
  return v[role] || v.VIEWER;
}

export default function ProfilePage() {
  const { user: ctxUser, updateUser } = useAuth();
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await auth.me();
        const u = data.data ?? data;
        if (!cancelled && u) {
          setMe(u);
          updateUser(u);
        }
      } catch {
        if (!cancelled) setMe(ctxUser);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load profile once on mount
  }, []);

  const user = me || ctxUser;
  const perms = permissionsForRole(user?.role);

  return (
    <div>
      <Topbar title="My Profile" user={user} />

      {loading ? (
        <div className={styles.skeleton} />
      ) : (
        <div className={styles.layout}>
          <div className={styles.hero}>
            <div className={`${styles.avatar} ${roleBg(user?.role)}`}>{initials(user?.name)}</div>
            <div>
              <h2 className={styles.name}>{user?.name}</h2>
              <p className={styles.email}>{user?.email}</p>
              <div className={styles.badges}>
                <RoleBadge role={user?.role} />
                <span
                  className={
                    user?.isActive ? styles.statusOn : styles.statusOff
                  }
                >
                  <span className={styles.dot} />
                  {user?.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>

          <section className={styles.section}>
            <h3 className={styles.h3}>Account info</h3>
            <dl className={styles.dl}>
              <div>
                <dt>User ID</dt>
                <dd className={styles.mono}>{user?.id}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</dd>
              </div>
              <div>
                <dt>Last updated</dt>
                <dd>{user?.updatedAt ? new Date(user.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</dd>
              </div>
            </dl>
          </section>

          <section className={styles.section}>
            <h3 className={styles.h3}>My role permissions</h3>
            <ul className={styles.checklist}>
              {PERMS.map((p) => (
                <li key={p.key} className={styles.checkItem}>
                  <span className={perms[p.key] ? styles.ok : styles.no}>
                    {perms[p.key] ? '✓' : '✗'}
                  </span>
                  <span>{p.label}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
