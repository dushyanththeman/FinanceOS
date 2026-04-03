import styles from './StatCard.module.css';

const tone = {
  green: styles.green,
  red: styles.red,
  accent: styles.accent,
  neutral: styles.neutral,
};

export default function StatCard({ label, value, valueClass }) {
  const vClass = valueClass && tone[valueClass] ? tone[valueClass] : styles.neutral;
  return (
    <div className={`${styles.card} ${label === 'Total Income' ? styles.incomeCard : ''}`.trim()}>
      <p className={styles.label}>{label}</p>
      <p className={`${styles.value} ${vClass}`}>{value}</p>
    </div>
  );
}
