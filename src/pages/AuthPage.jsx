import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import { firebaseConfigured, firebaseMissingKeys } from '../firebase';
import { useAuth } from '../components/AuthProvider';

function friendlyError(error) {
  const code = error?.code || '';
  const messages = {
    'auth/invalid-credential': 'The email or password is incorrect.',
    'auth/email-already-in-use': 'An account already exists for this email.',
    'auth/weak-password': 'Use a stronger password with at least 6 characters.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/too-many-requests': 'Too many attempts. Please wait and try again.',
  };
  return messages[code] || error?.message || 'Something went wrong. Please try again.';
}

export default function AuthPage() {
  const { login, register, resetPassword } = useAuth();
  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (mode === 'register') {
        await register(form.name, form.email, form.password);
      } else {
        await login(form.email, form.password);
      }
    } catch (error) {
      setMessage({ type: 'error', text: friendlyError(error) });
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!form.email.trim()) {
      setMessage({ type: 'error', text: 'Enter your email address first.' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await resetPassword(form.email);
      setMessage({ type: 'success', text: 'Password reset email sent.' });
    } catch (error) {
      setMessage({ type: 'error', text: friendlyError(error) });
    } finally {
      setBusy(false);
    }
  };

  if (!firebaseConfigured) {
    return (
      <div className="auth-page">
        <div className="auth-card setup-card">
          <div className="brand-mark large"><Boxes size={28} /></div>
          <h1>Connect Firebase first</h1>
          <p>Copy <code>.env.example</code> to <code>.env</code>, then add your Firebase web-app values.</p>
          <div className="missing-config">
            {firebaseMissingKeys.map((key) => <code key={key}>{key}</code>)}
          </div>
          <p className="muted">The included README contains the complete Firebase and Netlify setup.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <section className="auth-showcase">
        <div className="auth-brand">
          <div className="brand-mark"><Boxes size={22} /></div>
          <div>
            <strong>{import.meta.env.VITE_DASHBOARD_NAME || 'BuildFlow'}</strong>
            <span>{import.meta.env.VITE_COMPANY_NAME || 'Software House'}</span>
          </div>
        </div>
        <div className="showcase-content">
          <span className="auth-kicker"><ShieldCheck size={15} /> Secure internal build management</span>
          <h2>One organized place for apps, APK links, developers and QA approvals.</h2>
          <p>Track every Android build from upload to testing and release without losing links in chats.</p>
          <div className="feature-checks">
            <span><CheckCircle2 size={18} /> Separate apps and version history</span>
            <span><CheckCircle2 size={18} /> Developer attribution on every build</span>
            <span><CheckCircle2 size={18} /> QA testing, notes and release status</span>
          </div>
        </div>
        <div className="auth-visual" aria-hidden="true">
          <div className="visual-card visual-one"><span>v1.4.2</span><strong>Release build</strong><small>QA passed</small></div>
          <div className="visual-card visual-two"><span>3 apps</span><strong>12 active builds</strong><small>2 awaiting QA</small></div>
          <div className="visual-orb" />
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <div className="brand-mark"><Boxes size={21} /></div>
            <strong>{import.meta.env.VITE_DASHBOARD_NAME || 'BuildFlow'}</strong>
          </div>
          <div className="auth-heading">
            <span>{mode === 'login' ? 'Welcome back' : 'Join your workspace'}</span>
            <h1>{mode === 'login' ? 'Sign in to continue' : 'Create your account'}</h1>
            <p>{mode === 'login' ? 'Use your company email and password.' : 'The first account becomes administrator. Later accounts require admin approval.'}</p>
          </div>

          {message && <div className={`form-message ${message.type}`}>{message.text}</div>}

          <form onSubmit={submit} className="auth-form">
            {mode === 'register' && (
              <label className="field-label">
                Full name
                <div className="input-shell">
                  <UserRound size={18} />
                  <input value={form.name} onChange={update('name')} placeholder="e.g. Ahmad Khan" required autoComplete="name" />
                </div>
              </label>
            )}
            <label className="field-label">
              Email address
              <div className="input-shell">
                <Mail size={18} />
                <input type="email" value={form.email} onChange={update('email')} placeholder="name@company.com" required autoComplete="email" />
              </div>
            </label>
            <label className="field-label">
              Password
              <div className="input-shell">
                <LockKeyhole size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={update('password')}
                  placeholder="Minimum 6 characters"
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                <button type="button" className="input-action" onClick={() => setShowPassword((value) => !value)} aria-label="Show password">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {mode === 'login' && (
              <button type="button" className="text-button forgot" onClick={reset} disabled={busy}>Forgot password?</button>
            )}

            <button className="primary-button auth-submit" type="submit" disabled={busy}>
              {busy ? <span className="button-spinner" /> : <>{mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={18} /></>}
            </button>
          </form>

          <div className="auth-switch">
            <span>{mode === 'login' ? 'Need an account?' : 'Already registered?'}</span>
            <button className="text-button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setMessage(null); }}>
              {mode === 'login' ? 'Request access' : 'Sign in'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
