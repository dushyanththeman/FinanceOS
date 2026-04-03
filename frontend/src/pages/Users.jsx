import { useCallback, useEffect, useState } from 'react';
import { users as usersApi } from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import Topbar from '../components/Topbar';
import Pagination from '../components/Pagination';
import UserModal from '../components/UserModal';
import ConfirmModal from '../components/ConfirmModal';
import RoleBadge from '../components/RoleBadge';
import { parseValidationDetails } from '../components/RecordModal';
import { formatDate } from '../utils/format';
import styles from './Users.module.css';

const LIMIT = 10;

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [list, setList] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [serverFieldErrors, setServerFieldErrors] = useState(null);

  const [statusConfirm, setStatusConfirm] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: LIMIT,
        ...(search ? { search } : {}),
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(statusFilter === 'active'
          ? { isActive: true }
          : statusFilter === 'inactive'
            ? { isActive: false }
            : {}),
      };
      const { data } = await usersApi.list(params);
      setList(data.data || []);
      const pg = data.pagination;
      if (pg) {
        setTotal(pg.total);
        setTotalPages(pg.totalPages);
      }
    } catch (e) {
      showToast(e.response?.data?.error || 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, statusFilter, showToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleFilter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const openEdit = (u) => {
    setEditUser(u);
    setServerFieldErrors(null);
    setEditOpen(true);
  };

  const handleCreate = async (payload) => {
    setSaving(true);
    setServerFieldErrors(null);
    try {
      await usersApi.create(payload);
      showToast('User created', 'success');
      setCreateOpen(false);
      await loadUsers();
    } catch (e) {
      setServerFieldErrors(parseValidationDetails(e.response?.data));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (payload) => {
    setSaving(true);
    setServerFieldErrors(null);
    try {
      await usersApi.update(editUser.id, payload);
      showToast('User updated', 'success');
      setEditOpen(false);
      await loadUsers();
    } catch (e) {
      setServerFieldErrors(parseValidationDetails(e.response?.data));
    } finally {
      setSaving(false);
    }
  };

  const changeRole = async (target, newRole) => {
    if (target.id === currentUser.id) return;
    try {
      await usersApi.changeRole(target.id, { role: newRole });
      showToast('Role updated', 'success');
      await loadUsers();
    } catch (e) {
      showToast(e.response?.data?.error || 'Failed to update role', 'error');
    }
  };

  const askStatus = (u) => {
    setStatusConfirm(u);
  };

  const confirmStatusChange = async () => {
    if (!statusConfirm) return;
    setStatusLoading(true);
    try {
      await usersApi.changeStatus(statusConfirm.id, {
        isActive: !statusConfirm.isActive,
      });
      showToast('Status updated', 'success');
      setStatusConfirm(null);
      await loadUsers();
    } catch (e) {
      showToast(e.response?.data?.error || 'Failed to update status', 'error');
    } finally {
      setStatusLoading(false);
    }
  };

  const isSelf = (u) => u.id === currentUser?.id;

  return (
    <div>
      <Topbar title="Users" user={currentUser} />

      <div className={styles.filters}>
        <input
          type="search"
          placeholder="Search name or email…"
          value={search}
          onChange={handleFilter(setSearch)}
          className={styles.input}
        />
        <select
          value={roleFilter}
          onChange={handleFilter(setRoleFilter)}
          className={styles.select}
        >
          <option value="">All roles</option>
          <option value="ADMIN">Admin</option>
          <option value="ANALYST">Analyst</option>
          <option value="VIEWER">Viewer</option>
        </select>
        <select
          value={statusFilter}
          onChange={handleFilter(setStatusFilter)}
          className={styles.select}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.newBtn}
          onClick={() => {
            setServerFieldErrors(null);
            setCreateOpen(true);
          }}
        >
          + Create User
        </button>
      </div>

      {loading ? (
        <div className={styles.tableSkeleton} />
      ) : (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td className={styles.mono}>{u.email}</td>
                    <td>
                      {isSelf(u) ? (
                        <RoleBadge role={u.role} />
                      ) : (
                        <select
                          className={styles.roleSelect}
                          value={u.role}
                          onChange={(e) => changeRole(u, e.target.value)}
                        >
                          <option value="VIEWER">Viewer</option>
                          <option value="ANALYST">Analyst</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      )}
                    </td>
                    <td>
                      <span className={u.isActive ? styles.dotOn : styles.dotOff}>
                        <span className={styles.dot} />
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>{formatDate(u.createdAt)}</td>
                    <td>
                      <div className={styles.rowActions}>
                        <button
                          type="button"
                          className={styles.linkBtn}
                          disabled={isSelf(u)}
                          onClick={() => !isSelf(u) && openEdit(u)}
                          title={isSelf(u) ? 'Cannot edit your own account' : 'Edit'}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={styles.linkBtn}
                          disabled={isSelf(u)}
                          onClick={() => !isSelf(u) && askStatus(u)}
                          title={isSelf(u) ? 'Cannot change your own status' : 'Toggle status'}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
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

      <UserModal
        open={createOpen}
        mode="create"
        saving={saving}
        serverFieldErrors={serverFieldErrors}
        onClose={() => {
          setCreateOpen(false);
          setServerFieldErrors(null);
        }}
        onSubmit={handleCreate}
      />

      <UserModal
        open={editOpen}
        mode="edit"
        initial={editUser}
        saving={saving}
        serverFieldErrors={serverFieldErrors}
        onClose={() => {
          setEditOpen(false);
          setEditUser(null);
          setServerFieldErrors(null);
        }}
        onSubmit={handleEdit}
      />

      <ConfirmModal
        open={!!statusConfirm}
        title={statusConfirm?.isActive ? 'Deactivate user?' : 'Activate user?'}
        message={
          statusConfirm
            ? `User ${statusConfirm.email} will be marked ${
                statusConfirm.isActive ? 'inactive' : 'active'
              }.`
            : ''
        }
        confirmLabel={statusConfirm?.isActive ? 'Deactivate' : 'Activate'}
        danger={!!statusConfirm?.isActive}
        loading={statusLoading}
        onConfirm={confirmStatusChange}
        onCancel={() => setStatusConfirm(null)}
      />
    </div>
  );
}
