import { KeyRound, Save, ShieldCheck, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import StatusBadge from '../components/StatusBadge';
import { updateOwnProfile } from '../services/firestore';

export default function SettingsPage({ profile, notify }) {
  const [name, setName] = useState(profile.name || '');
  const [busy, setBusy] = useState(false);

  useEffect(() => setName(profile.name || ''), [profile.name]);

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await updateOwnProfile(profile.id, { name });
      notify('success', 'Profile updated', 'Your display name was saved.');
    } catch (error) {
      notify('error', 'Unable to save profile', error.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="page-stack settings-layout">
      <section className="page-toolbar"><div><span className="eyebrow">Workspace preferences</span><h2>Your account</h2><p>Update your visible name and review the access assigned by your administrator.</p></div></section>
      <section className="settings-grid">
        <article className="content-card">
          <div className="settings-card-heading"><div className="settings-icon"><UserRound size={21} /></div><div><h3>Profile details</h3><p>This name appears beside every build or QA review you perform.</p></div></div>
          <form className="form-grid" onSubmit={save}>
            <label className="field-label full">Full name<input className="standard-input" value={name} onChange={(e) => setName(e.target.value)} required /></label>
            <label className="field-label full">Email address<input className="standard-input" value={profile.email || ''} disabled /></label>
            <div className="form-actions full"><button className="primary-button" disabled={busy}>{busy ? 'Saving…' : <><Save size={18} /> Save profile</>}</button></div>
          </form>
        </article>
        <article className="content-card">
          <div className="settings-card-heading"><div className="settings-icon purple"><ShieldCheck size={21} /></div><div><h3>Access and security</h3><p>Authentication is handled securely by Firebase Email/Password.</p></div></div>
          <div className="access-summary"><div><span>Role</span><StatusBadge value={profile.role} type="role" /></div><div><span>Account status</span><StatusBadge value={profile.status} type="user" /></div><div><span>Password</span><strong><KeyRound size={16} /> Managed through Firebase Auth</strong></div></div>
          <div className="notice-banner"><ShieldCheck size={20} /><div><strong>Security reminder</strong><p>Keep the Firebase service account and Cloudinary API secret only in Netlify server environment variables. Never expose them through VITE_ variables.</p></div></div>
        </article>
      </section>
    </div>
  );
}
