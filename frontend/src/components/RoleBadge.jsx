import styles from './RoleBadge.module.css';

const map = {
  ADMIN: styles.admin,
  ANALYST: styles.analyst,
  VIEWER: styles.viewer,
};

export default function RoleBadge({ role }) {
  return (
    <span className={`${styles.badge} ${map[role] || styles.viewer}`}>
      {role}
    </span>
  );
}
