import { useEffect, useState } from 'react';
import styles from './RecordModal.module.css';

const empty = {
  amount: '',
  type: 'INCOME',
  category: '',
  date: '',
  notes: '',
};

export default function RecordModal({
  open,
  mode,
  initial,
  saving,
  serverFieldErrors,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(empty);
  const [localErrors, setLocalErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    if (initial && mode === 'edit') {
      const d = initial.date ? new Date(initial.date) : new Date();
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      setForm({
        amount: initial.amount != null ? String(initial.amount) : '',
        type: initial.type || 'INCOME',
        category: initial.category || '',
        date: `${y}-${m}-${day}`,
        notes: initial.notes || '',
      });
    } else {
      const t = new Date();
      const y = t.getFullYear();
      const m = String(t.getMonth() + 1).padStart(2, '0');
      const day = String(t.getDate()).padStart(2, '0');
      setForm({ ...empty, date: `${y}-${m}-${day}` });
    }
    setLocalErrors({});
  }, [open, initial, mode]);

  useEffect(() => {
    if (serverFieldErrors && typeof serverFieldErrors === 'object') {
      setLocalErrors((e) => ({ ...e, ...serverFieldErrors }));
    }
  }, [serverFieldErrors]);

  if (!open) return null;

  const err = (name) => {
    const v = localErrors[name];
    return v ? (Array.isArray(v) ? v[0] : v) : null;
  };

  const handleChange = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
  };

  const validate = () => {
    const e = {};
    const amt = Number(form.amount);
    if (!form.amount || Number.isNaN(amt) || amt <= 0) {
      e.amount = 'Amount must be a positive number';
    }
    if (!form.type) e.type = 'Type is required';
    if (!form.category?.trim()) e.category = 'Category is required';
    if (!form.date) e.date = 'Date is required';
    setLocalErrors((prev) => {
      const next = { ...prev };
      ['amount', 'type', 'category', 'date', 'notes'].forEach((k) => {
        if (e[k]) next[k] = e[k];
        else delete next[k];
      });
      return next;
    });
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    const payload = {
      amount: Number(form.amount),
      type: form.type,
      category: form.category.trim(),
      date: new Date(form.date).toISOString(),
      notes: form.notes?.trim() || undefined,
    };
    onSubmit(payload);
  };

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className={styles.title}>{mode === 'edit' ? 'Edit record' : 'New record'}</h2>
        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.field}>
            <span>Amount</span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.amount}
              onChange={(e) => handleChange('amount', e.target.value)}
              className={styles.input}
            />
            {err('amount') && <span className={styles.err}>{err('amount')}</span>}
          </label>
          <label className={styles.field}>
            <span>Type</span>
            <select
              value={form.type}
              onChange={(e) => handleChange('type', e.target.value)}
              className={styles.input}
            >
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
            </select>
            {err('type') && <span className={styles.err}>{err('type')}</span>}
          </label>
          <label className={styles.field}>
            <span>Category</span>
            <input
              type="text"
              value={form.category}
              onChange={(e) => handleChange('category', e.target.value)}
              className={styles.input}
            />
            {err('category') && <span className={styles.err}>{err('category')}</span>}
          </label>
          <label className={styles.field}>
            <span>Date</span>
            <input
              type="date"
              value={form.date}
              onChange={(e) => handleChange('date', e.target.value)}
              className={styles.input}
            />
            {err('date') && <span className={styles.err}>{err('date')}</span>}
          </label>
          <label className={styles.field}>
            <span>Notes (optional)</span>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              className={styles.textarea}
            />
            {err('notes') && <span className={styles.err}>{err('notes')}</span>}
          </label>

          {localErrors._api && <p className={styles.apiErr}>{localErrors._api}</p>}

          <div className={styles.actions}>
            <button type="button" className={styles.cancel} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.save} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function parseValidationDetails(data) {
  if (!data?.details || typeof data.details !== 'object') {
    return { _api: data?.error || 'Request failed' };
  }
  const out = {};
  Object.entries(data.details).forEach(([k, v]) => {
    out[k] = Array.isArray(v) ? v[0] : v;
  });
  if (data.error) out._api = data.error;
  return out;
}
