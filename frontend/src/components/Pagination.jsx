import styles from './Pagination.module.css';

export default function Pagination({ page, totalPages, total, limit, onPageChange }) {
  if (totalPages <= 1 && total <= limit) {
    return total > 0 ? (
      <p className={styles.meta}>
        Showing {total} record{total !== 1 ? 's' : ''}
      </p>
    ) : null;
  }

  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className={styles.wrap}>
      <p className={styles.meta}>
        Page {page} of {totalPages} · {start}–{end} of {total}
      </p>
      <div className={styles.btns}>
        <button
          type="button"
          className={styles.btn}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className={styles.btn}
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
