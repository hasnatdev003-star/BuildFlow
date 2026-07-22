import {
  Check,
  Clock3,
  Search,
  Shield,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { updateTeamMember } from '../services/firestore';
import { formatDate, initials } from '../utils/format';

export default function TeamPage({ users, currentProfile, notify }) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    return users.filter((user) => !term || [user.name, user.email, user.role, user.status].some((value) => String(value || '').toLowerCase().includes(term)));
  }, [users, search]);

  const pending = users.filter((user) => user.status === 'pending').length;
  const developers = users.filter((user) => user.status === 'active' && user.role === 'developer').length;
  const qa = users.filter((user) => user.status === 'active' && user.role === 'qa').length;

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await updateTeamMember(editing.id, {
        name: editing.name.trim(),
        role: editing.role,
        status: editing.status,
      });
      notify('success', 'Team member updated', `${editing.name}'s access was saved.`);
      setEditing(null);
    } catch (error) {
      notify('error', 'Unable to update user', error.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="page-stack">
      <section className="page-toolbar">
        <div><span className="eyebrow">Access management</span><h2>Developers, QA and administrators</h2><p>Approve new accounts and assign the minimum role each person needs.</p></div>
      </section>

      <section className="mini-stats">
        <div><span className="mini-stat-icon"><Users size={18} /></span><p><strong>{users.length}</strong><span>Total accounts</span></p></div>
        <div><span className="mini-stat-icon warning"><Clock3 size={18} /></span><p><strong>{pending}</strong><span>Pending approval</span></p></div>
        <div><span className="mini-stat-icon success"><UserCog size={18} /></span><p><strong>{developers}</strong><span>Developers</span></p></div>
        <div><span className="mini-stat-icon purple"><Shield size={18} /></span><p><strong>{qa}</strong><span>QA members</span></p></div>
      </section>

      <section className="content-card">
        <div className="filter-row"><div className="search-box team-search"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search team members…" /></div></div>
        {filtered.length ? (
          <div className="table-wrap team-table">
            <table>
              <thead><tr><th>Team member</th><th>Role</th><th>Status</th><th>Joined</th><th>Access</th></tr></thead>
              <tbody>
                {filtered.map((user) => (
                  <tr key={user.id}>
                    <td><div className="member-cell"><div className="avatar">{initials(user.name)}</div><div><strong>{user.name}</strong><span>{user.email}</span></div></div></td>
                    <td><StatusBadge value={user.role} type="role" /></td>
                    <td><StatusBadge value={user.status} type="user" /></td>
                    <td>{formatDate(user.createdAt)}</td>
                    <td><button className="secondary-button small-button" onClick={() => setEditing({ ...user })} disabled={user.id === currentProfile.id}><UserCheck size={16} /> Manage</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState icon={Users} title="No matching team members" description="Try a different search term." />}
      </section>

      <Modal open={Boolean(editing)} onClose={() => !busy && setEditing(null)} title="Manage team access" subtitle={editing?.email}>
        {editing && <form className="form-grid" onSubmit={save}>
          <label className="field-label full">Display name<input className="standard-input" value={editing.name || ''} onChange={(e) => setEditing((current) => ({ ...current, name: e.target.value }))} required /></label>
          <label className="field-label">Role<select className="standard-input" value={editing.role} onChange={(e) => setEditing((current) => ({ ...current, role: e.target.value }))}><option value="developer">Developer</option><option value="qa">QA tester</option><option value="viewer">Viewer</option><option value="admin">Administrator</option></select></label>
          <label className="field-label">Account status<select className="standard-input" value={editing.status} onChange={(e) => setEditing((current) => ({ ...current, status: e.target.value }))}><option value="pending">Pending</option><option value="active">Active</option><option value="disabled">Disabled</option></select></label>
          <div className="role-help full">
            <p><strong>Developer:</strong> can add builds. <strong>QA:</strong> can test builds and change QA/release status. <strong>Viewer:</strong> read-only. <strong>Admin:</strong> full workspace management.</p>
          </div>
          <div className="form-actions full"><button type="button" className="secondary-button" onClick={() => setEditing(null)}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? 'Saving…' : <><Check size={18} /> Save access</>}</button></div>
        </form>}
      </Modal>
    </div>
  );
}
