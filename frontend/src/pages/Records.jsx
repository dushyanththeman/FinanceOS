import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { records as recordsApi } from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import Topbar from '../components/Topbar';
import Pagination from '../components/Pagination';
import RecordModal, { parseValidationDetails } from '../components/RecordModal';
import ConfirmModal from '../components/ConfirmModal';
import { formatCurrency, formatDate } from '../utils/format';
import styles from './Records.module.css';

const LIMIT = 10;
const DEBOUNCE_MS = 400;

export default function RecordsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();

  const [list, setList] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);

  const [searchNotesInput, setSearchNotesInput] = useState('');
  const [search, setSearch] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [editRecord, setEditRecord] = useState(null);
  const [saving, setSaving] = useState(false);
  const [serverFieldErrors, setServerFieldErrors] = useState(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const canWrite = user?.role === 'ANALYST' || user?.role === 'ADMIN';
  const canDelete = user?.role === 'ADMIN';

  useEffect(() => {
    if (location.state?.dashboardMessage) {
      showToast(location.state.dashboardMessage, 'info');
      window.history.replaceState({}, document.title);
    }
  }, [location.state, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchNotesInput);
      setPage(1);
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [searchNotesInput]);

  useEffect(() => {
    const t = setTimeout(() => {
      setCategory(categoryInput);
      setPage(1);
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [categoryInput]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: LIMIT,
        ...(search ? { search } : {}),
        ...(type ? { type } : {}),
        ...(category ? { category } : {}),
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
      };
      const { data } = await recordsApi.list(params);
      setList(data.data || []);
      const pg = data.pagination;
      if (pg) {
        setTotal(pg.total);
        setTotalPages(pg.totalPages);
      }
    } catch (e) {
      showToast(e.response?.data?.error || 'Failed to load records', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, type, category, from, to, showToast]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const clearFilters = () => {
    setSearchNotesInput('');
    setSearch('');
    setCategoryInput('');
    setCategory('');
    setType('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const openCreate = () => {
    setModalMode('create');
    setEditRecord(null);
    setServerFieldErrors(null);
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setModalMode('edit');
    setEditRecord(r);
    setServerFieldErrors(null);
    setModalOpen(true);
  };

  const handleSave = async (payload) => {
    setSaving(true);
    setServerFieldErrors(null);
    try {
      if (modalMode === 'create') {
        await recordsApi.create(payload);
        showToast('Record created', 'success');
      } else {
        await recordsApi.update(editRecord.id, payload);
        showToast('Record updated', 'success');
      }
      setModalOpen(false);
      await loadRecords();
    } catch (e) {
      const d = e.response?.data;
      setServerFieldErrors(parseValidationDetails(d));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (r) => {
    setDeleteTarget(r);
    setConfirmOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await recordsApi.remove(deleteTarget.id);
      showToast('Record removed', 'success');
      setConfirmOpen(false);
      setDeleteTarget(null);
      await loadRecords();
    } catch (e) {
      showToast(e.response?.data?.error || 'Delete failed', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div>
      <Topbar title="Records" user={user} />

      <div className={styles.filters}>
        <input
          type="search"
          placeholder="Search notes…"
          value={searchNotesInput}
          onChange={(e) => setSearchNotesInput(e.target.value)}
          className={styles.input}
        />
        <input
          type="text"
          placeholder="Filter by category…"
          value={categoryInput}
          onChange={(e) => setCategoryInput(e.target.value)}
          className={styles.input}
        />
        <select
          value={type}
          onChange={handleFilterChange(setType)}
          className={styles.select}
        >
          <option value="">All types</option>
          <option value="INCOME">Income</option>
          <option value="EXPENSE">Expense</option>
        </select>
        <input
          type="date"
          value={from}
          onChange={handleFilterChange(setFrom)}
          className={styles.input}
        />
        <input
          type="date"
          value={to}
          onChange={handleFilterChange(setTo)}
          className={styles.input}
        />
        <button type="button" className={styles.clear} onClick={clearFilters}>
          Clear filters
        </button>
      </div>

      <div className={styles.actions}>
        {canWrite && (
          <button type="button" className={styles.newBtn} onClick={openCreate}>
            + New Record
          </button>
        )}
      </div>

      {loading ? (
        <div className={styles.tableSkeleton} />
      ) : list.length === 0 ? (
        <div className={styles.empty}>
          <p>No records match your filters.</p>
        </div>
      ) : (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id}>
                    <td>{formatDate(r.date)}</td>
                    <td>{r.category}</td>
                    <td>
                      <span className={r.type === 'INCOME' ? styles.badgeIn : styles.badgeOut}>
                        {r.type}
                      </span>
                    </td>
                    <td
                      className={r.type === 'INCOME' ? styles.amountIncome : styles.amountExpense}
                    >
                      {r.type === 'INCOME' ? '+' : '-'}
                      {formatCurrency(r.amount)}
                    </td>
                    <td className={styles.notes}>{r.notes || '—'}</td>
                    <td>
                      <div className={styles.rowActions}>
                        {canWrite && (
                          <button
                            type="button"
                            className={styles.iconBtn}
                            title="Edit"
                            onClick={() => openEdit(r)}
                          >
                            ✎
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            className={styles.iconBtnDanger}
                            title="Delete"
                            onClick={() => confirmDelete(r)}
                          >
                            🗑
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={LIMIT}
            onPageChange={setPage}
          />
        </>
      )}

      <RecordModal
        open={modalOpen}
        mode={modalMode}
        initial={editRecord}
        saving={saving}
        serverFieldErrors={serverFieldErrors}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
      />

      <ConfirmModal
        open={confirmOpen}
        title="Delete record?"
        message="This will soft-delete the record. It can be restored only from the database."
        confirmLabel="Delete"
        danger
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => {
          setConfirmOpen(false);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
