import {
  AppWindow,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  PackageOpen,
  ShieldCheck,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { formatDate } from '../utils/format';

export default function DashboardPage({ apps, builds, onOpenBuilds }) {
  const pending = builds.filter((item) => ['pending', 'testing'].includes(item.qaStatus));
  const passed = builds.filter((item) => item.qaStatus === 'passed');
  const released = builds.filter((item) => item.releaseStage === 'released');
  const stats = [
    { label: 'Applications', value: apps.length, icon: AppWindow, note: 'Products in this workspace' },
    { label: 'Total builds', value: builds.length, icon: PackageOpen, note: 'All debug and release builds' },
    { label: 'Awaiting QA', value: pending.length, icon: Clock3, note: 'Pending or under testing' },
    { label: 'Released', value: released.length, icon: CheckCircle2, note: 'Approved and published builds' },
  ];

  const recent = builds.slice(0, 6);
  const completion = builds.length ? Math.round((passed.length / builds.length) * 100) : 0;

  return (
    <div className="page-stack">
      <section className="welcome-banner">
        <div>
          <span className="eyebrow"><ShieldCheck size={14} /> Delivery overview</span>
          <h2>Keep every build traceable from developer upload to QA release.</h2>
          <p>Use one verified link, version record and approval history for every application.</p>
        </div>
        <button className="primary-button" onClick={onOpenBuilds}>View build pipeline <ArrowUpRight size={18} /></button>
      </section>

      <section className="stats-grid">
        {stats.map(({ label, value, icon: Icon, note }) => (
          <article className="stat-card" key={label}>
            <div className="stat-icon"><Icon size={20} /></div>
            <div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
          </article>
        ))}
      </section>

      <section className="dashboard-grid">
        <article className="content-card wide-card">
          <div className="card-header">
            <div><span className="card-kicker">Latest activity</span><h3>Recent builds</h3></div>
            <button className="text-button" onClick={onOpenBuilds}>See all builds</button>
          </div>
          {recent.length ? (
            <div className="table-wrap compact-table">
              <table>
                <thead><tr><th>Application</th><th>Version</th><th>Type</th><th>Uploaded by</th><th>QA</th><th>Date</th></tr></thead>
                <tbody>
                  {recent.map((build) => (
                    <tr key={build.id}>
                      <td><div className="table-primary"><span className="app-dot" />{build.appName}</div></td>
                      <td><strong>v{build.versionName}</strong><small>#{build.versionCode}</small></td>
                      <td><StatusBadge value={build.buildType} type="build" /></td>
                      <td>{build.uploadedByName}</td>
                      <td><StatusBadge value={build.qaStatus} type="qa" /></td>
                      <td>{formatDate(build.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={PackageOpen} title="No builds yet" description="Your most recent app builds will appear here." />
          )}
        </article>

        <article className="content-card progress-card">
          <div className="card-header"><div><span className="card-kicker">Quality snapshot</span><h3>QA completion</h3></div></div>
          <div className="progress-ring" style={{ '--progress': `${completion * 3.6}deg` }}>
            <div><strong>{completion}%</strong><span>passed</span></div>
          </div>
          <div className="quality-list">
            <div><span><i className="quality-dot passed" />Passed</span><strong>{passed.length}</strong></div>
            <div><span><i className="quality-dot pending" />Awaiting QA</span><strong>{pending.length}</strong></div>
            <div><span><i className="quality-dot failed" />Failed</span><strong>{builds.filter((b) => b.qaStatus === 'failed').length}</strong></div>
          </div>
        </article>
      </section>
    </div>
  );
}
