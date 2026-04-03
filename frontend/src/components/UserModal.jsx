import { useEffect, useState } from 'react';
import styles from './UserModal.module.css';

export default function UserModal({ open, mode, initial, saving, serverFieldErrors, onClose, onSubmit }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'VIEWER',
  });
  const [localErrors, setLocalErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initial) {
      setForm({
        name: initial.name || '',
        email: initial.email || '',
        password: '',
        role: initial.role || 'VIEWER',
      });
    } else {
      setForm({
        name: '',
        email: '',
        password: '',
        role: 'VIEWER',
      });
    }
    setLocalErrors({});
  }, [open, mode, initial]);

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
    if (!form.name?.trim()) e.name = 'Name is required';
    if (!form.email?.trim()) e.email = 'Email is required';
    if (mode === 'create') {
      if (!form.password || form.password.length < 8) {
        e.password = 'Password must be at least 8 characters';
      }
    }
    setLocalErrors((prev) => {
      const next = { ...prev };
      const keys = mode === 'create' ? ['name', 'email', 'password', 'role'] : ['name', 'email'];
      keys.forEach((k) => {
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
    if (mode === 'create') {
      onSubmit({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
    } else {
      onSubmit({
        name: form.name.trim(),
        email: form.email.trim(),
      });
    }
  };

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className={styles.title}>{mode === 'edit' ? 'Edit user' : 'Create user'}</h2>
        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.field}>
            <span>Name</span>
            <input
              type="text"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              className={styles.input}
            />
            {err('name') && <span className={styles.err}>{err('name')}</span>}
          </label>
          <label className={styles.field}>
            <span>Email</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              className={styles.input}
            />
            {err('email') && <span className={styles.err}>{err('email')}</span>}
          </label>
          {mode === 'create' && (
            <>
              <label className={styles.field}>
                <span>Password</span>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  className={styles.input}
                />
                <span className={styles.hint}>
                  Min 8 chars, must include uppercase, lowercase, number
                </span>
                {err('password') && <span className={styles.err}>{err('password')}</span>}
              </label>
              <label className={styles.field}>
                <span>Role</span>
                <select
                  value={form.role}
                  onChange={(e) => handleChange('role', e.target.value)}
                  className={styles.input}
                >
                  <option value="VIEWER">Viewer</option>
                  <option value="ANALYST">Analyst</option>
                  <option value="ADMIN">Admin</option>
                </select>
                {err('role') && <span className={styles.err}>{err('role')}</span>}
              </label>
            </>
          )}

          {localErrors._api && <p className={styles.apiErr}>{localErrors._api}</p>}

          <div className={styles.actions}>
            <button type="button" className={styles.cancel} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.save} disabled={saving}>
              {saving ? 'Saving…' : mode === 'edit' ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
