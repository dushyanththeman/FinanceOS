import RoleBadge from './RoleBadge';
import styles from './Topbar.module.css';

export default function Topbar({ title, user }) {
  const initials = (name) => {
    if (!name) return '?';
    const p = String(name).trim().split(/\s+/);
    if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
    return (p[0][0] + p[p.length - 1][0]).toUpperCase();
  };

  const eyebrow = title === 'Dashboard' ? 'Overview' : title;

  return (
    <header className={styles.bar}>
      <div className={styles.left}>
        <div className={styles.eyebrow}>{eyebrow}</div>
        <h1 className={styles.title}>{title}</h1>
      </div>
      {user && (
        <div className={styles.userChip}>
          <div className={styles.chipAvatar} aria-hidden>
            {initials(user.name || user.email)}
          </div>
          <div className={styles.chipMeta}>
            <span className={styles.userHint}>{user.email}</span>
            <RoleBadge role={user.role} />
          </div>
        </div>
      )}
    </header>
  );
}
