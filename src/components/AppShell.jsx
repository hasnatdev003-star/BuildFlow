import {
  AppWindow,
  Boxes,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PackageOpen,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthProvider';
import { initials } from '../utils/format';

const navItems = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'apps', label: 'Applications', icon: AppWindow },
  { id: 'builds', label: 'Builds & QA', icon: PackageOpen },
  { id: 'team', label: 'Team', icon: Users, adminOnly: true },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function resolveRoute() {
  const page = window.location.hash.replace('#/', '').replace('#', '');
  return navItems.some((item) => item.id === page) ? page : 'dashboard';
}

export default function AppShell({ children, counts = {}, onNavigate }) {
  const { profile, logout } = useAuth();
  const [route, setRoute] = useState(resolveRoute);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('buildflow-theme') || 'light');

  useEffect(() => {
    const onHashChange = () => setRoute(resolveRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('buildflow-theme', theme);
  }, [theme]);

  useEffect(() => {
    onNavigate?.(route);
  }, [route, onNavigate]);

  const visibleNav = useMemo(
    () => navItems.filter((item) => !item.adminOnly || profile?.role === 'admin'),
    [profile?.role],
  );

  const navigate = (id) => {
    window.location.hash = `#/${id}`;
    setRoute(id);
    setMobileOpen(false);
  };

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark"><Boxes size={22} /></div>
          {!collapsed && (
            <div className="brand-copy">
              <strong>{import.meta.env.VITE_DASHBOARD_NAME || 'BuildFlow'}</strong>
              <span>{import.meta.env.VITE_COMPANY_NAME || 'Software House'}</span>
            </div>
          )}
          <button className="mobile-close icon-button" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <span className="sidebar-section-label">Workspace</span>
          {visibleNav.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${route === id ? 'active' : ''}`}
              onClick={() => navigate(id)}
              title={collapsed ? label : undefined}
            >
              <Icon size={19} />
              {!collapsed && <span>{label}</span>}
              {!collapsed && id === 'builds' && counts.pendingQa > 0 && (
                <span className="nav-count">{counts.pendingQa}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar">{initials(profile?.name)}</div>
            {!collapsed && (
              <div className="sidebar-user-copy">
                <strong>{profile?.name}</strong>
                <span>{profile?.role}</span>
              </div>
            )}
          </div>
          <button className="nav-item logout" onClick={logout} title={collapsed ? 'Sign out' : undefined}>
            <LogOut size={18} />
            {!collapsed && <span>Sign out</span>}
          </button>
          <button className="collapse-button" onClick={() => setCollapsed((value) => !value)} aria-label="Collapse sidebar">
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>
      </aside>

      {mobileOpen && <button className="sidebar-overlay" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu size={21} />
            </button>
            <div>
              <span className="eyebrow"><ClipboardCheck size={14} /> Internal delivery workspace</span>
              <h1>{navItems.find((item) => item.id === route)?.label || 'Overview'}</h1>
            </div>
          </div>
          <div className="topbar-actions">
            <button
              className="icon-button"
              onClick={() => setTheme((value) => (value === 'light' ? 'dark' : 'light'))}
              aria-label="Toggle color theme"
            >
              {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
            </button>
            <div className="topbar-profile">
              <div className="avatar small-avatar">{initials(profile?.name)}</div>
              <div>
                <strong>{profile?.name}</strong>
                <span>{profile?.role}</span>
              </div>
            </div>
          </div>
        </header>
        <div className="page-container">{children}</div>
      </main>
    </div>
  );
}
