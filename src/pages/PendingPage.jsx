import { Clock3, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../components/AuthProvider';

export default function PendingPage() {
  const { profile, logout } = useAuth();
  const disabled = profile?.status === 'disabled';
  const missing = !profile;
  return (
    <div className="pending-page">
      <div className="pending-card">
        <div className="pending-icon"><Clock3 size={32} /></div>
        <span className="eyebrow"><ShieldCheck size={14} /> {disabled ? 'Account disabled' : missing ? 'Profile setup incomplete' : 'Account approval required'}</span>
        <h1>Hello, {profile?.name || 'team member'}</h1>
        <p>{disabled ? 'Your workspace access has been disabled. Contact an administrator if you believe this is a mistake.' : missing ? 'Your authentication account exists, but the Firestore profile could not be loaded. Check the Firebase rules and setup instructions, then sign out and try again.' : 'Your account was created successfully. An administrator must activate it and choose your role before you can access company builds.'}</p>
        <div className="pending-details">
          <div><span>Email</span><strong>{profile?.email}</strong></div>
          <div><span>Current status</span><strong>{profile?.status || 'pending'}</strong></div>
          <div><span>Requested role</span><strong>{profile?.role || 'developer'}</strong></div>
        </div>
        <button className="secondary-button" onClick={logout}><LogOut size={18} /> Sign out</button>
      </div>
    </div>
  );
}
