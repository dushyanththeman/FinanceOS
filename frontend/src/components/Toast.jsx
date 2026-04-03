import styles from './Toast.module.css';

const typeClass = {
  success: styles.success,
  error: styles.error,
  info: styles.info,
};

export default function Toast({ message, type, onDismiss }) {
  return (
    <div className={`${styles.toast} ${typeClass[type] || styles.info}`}>
      <p className={styles.msg}>{message}</p>
      <button type="button" className={styles.close} onClick={onDismiss} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}
