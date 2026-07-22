import { useCallback, useEffect, useMemo, useState } from 'react';
import AppShell from './components/AppShell';
import { useAuth } from './components/AuthProvider';
import LoadingScreen from './components/LoadingScreen';
import Toast from './components/Toast';
import AuthPage from './pages/AuthPage';
import PendingPage from './pages/PendingPage';
import DashboardPage from './pages/DashboardPage';
import AppsPage from './pages/AppsPage';
import BuildsPage from './pages/BuildsPage';
import TeamPage from './pages/TeamPage';
import SettingsPage from './pages/SettingsPage';
import { subscribeApps, subscribeBuilds, subscribeUsers } from './services/firestore';

function currentRoute() {
  const route = window.location.hash.replace('#/', '').replace('#', '');
  return ['dashboard', 'apps', 'builds', 'team', 'settings'].includes(route) ? route : 'dashboard';
}

export default function App() {
  const auth = useAuth();
  const [route, setRoute] = useState(currentRoute);
  const [apps, setApps] = useState([]);
  const [builds, setBuilds] = useState([]);
  const [users, setUsers] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const notify = useCallback((type, title, message = '') => {
    setToast({ type, title, message });
    window.clearTimeout(window.__buildflowToastTimer);
    window.__buildflowToastTimer = window.setTimeout(() => setToast(null), 5000);
  }, []);

  useEffect(() => {
    if (!auth.isActive) {
      setApps([]);
      setBuilds([]);
      setUsers([]);
      setDataLoading(false);
      return undefined;
    }

    setDataLoading(true);
    let appsReady = false;
    let buildsReady = false;
    let usersReady = !auth.isAdmin;
    const checkReady = () => {
      if (appsReady && buildsReady && usersReady) setDataLoading(false);
    };
    const onError = (error) => {
      setDataLoading(false);
      notify('error', 'Unable to load workspace', error.message);
    };

    const unsubscribeApps = subscribeApps((items) => {
      setApps(items);
      appsReady = true;
      checkReady();
    }, onError);

    const unsubscribeBuilds = subscribeBuilds((items) => {
      setBuilds(items);
      buildsReady = true;
      checkReady();
    }, onError);

    const unsubscribeUsers = auth.isAdmin
      ? subscribeUsers((items) => {
          setUsers(items);
          usersReady = true;
          checkReady();
        }, onError)
      : undefined;

    return () => {
      unsubscribeApps?.();
      unsubscribeBuilds?.();
      unsubscribeUsers?.();
    };
  }, [auth.isActive, auth.isAdmin, notify]);

  const counts = useMemo(() => ({
    pendingQa: builds.filter((build) => ['pending', 'testing'].includes(build.qaStatus)).length,
  }), [builds]);

  if (auth.loading) return <LoadingScreen />;
  if (!auth.isAuthenticated) return <AuthPage />;
  if (!auth.profile) return <PendingPage />;
  if (auth.profile.status !== 'active') return <PendingPage />;

  const navigate = (page) => {
    window.location.hash = `#/${page}`;
    setRoute(page);
  };

  const page = (() => {
    if (dataLoading) return <LoadingScreen label="Loading workspace data…" />;
    switch (route) {
      case 'apps':
        return <AppsPage apps={apps} builds={builds} users={users} profile={auth.profile} isAdmin={auth.isAdmin} notify={notify} />;
      case 'builds':
        return <BuildsPage apps={apps} builds={builds} profile={auth.profile} isAdmin={auth.isAdmin} canUploadBuilds={auth.canUploadBuilds} canReviewBuilds={auth.canReviewBuilds} notify={notify} />;
      case 'team':
        return auth.isAdmin
          ? <TeamPage users={users} currentProfile={auth.profile} notify={notify} />
          : <DashboardPage apps={apps} builds={builds} onOpenBuilds={() => navigate('builds')} />;
      case 'settings':
        return <SettingsPage profile={auth.profile} notify={notify} />;
      case 'dashboard':
      default:
        return <DashboardPage apps={apps} builds={builds} onOpenBuilds={() => navigate('builds')} />;
    }
  })();

  return (
    <>
      <AppShell counts={counts} onNavigate={setRoute}>{page}</AppShell>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
