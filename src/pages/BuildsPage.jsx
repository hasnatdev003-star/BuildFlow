import {
  CheckCircle2,
  CircleAlert,
  Download,
  ExternalLink,
  FileArchive,
  Filter,
  Link2,
  PackageOpen,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { cloudinaryApkUploadEnabled } from '../firebase';
import {
  createBuildRecord,
  deleteBuildRecord,
  reviewBuild,
} from '../services/firestore';
import { uploadCloudinaryFile } from '../services/cloudinary';
import { formatDate } from '../utils/format';

const initialBuild = {
  appId: '',
  appName: '',
  versionName: '',
  versionCode: '',
  buildType: 'debug',
  releaseStage: 'qa',
  downloadUrl: '',
  releaseNotes: '',
  issueRefs: '',
};

export default function BuildsPage({
  apps,
  builds,
  profile,
  isAdmin,
  canUploadBuilds,
  canReviewBuilds,
  notify,
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [reviewing, setReviewing] = useState(null);
  const [details, setDetails] = useState(null);
  const [form, setForm] = useState(initialBuild);
  const [file, setFile] = useState(null);
  const [sourceMode, setSourceMode] = useState('link');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [openingId, setOpeningId] = useState('');
  const [search, setSearch] = useState('');
  const [appFilter, setAppFilter] = useState('all');
  const [qaFilter, setQaFilter] = useState('all');
  const fileInput = useRef(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return builds.filter((build) => {
      const matchesTerm = !term || [build.appName, build.versionName, build.uploadedByName, build.issueRefs]
        .some((value) => String(value || '').toLowerCase().includes(term));
      const matchesApp = appFilter === 'all' || build.appId === appFilter;
      const matchesQa = qaFilter === 'all' || build.qaStatus === qaFilter;
      return matchesTerm && matchesApp && matchesQa;
    });
  }, [builds, search, appFilter, qaFilter]);

  const openAdd = () => {
    setForm({ ...initialBuild, appId: apps[0]?.id || '', appName: apps[0]?.name || '' });
    setFile(null);
    setUploadProgress(0);
    setSourceMode('link');
    setAddOpen(true);
  };

  const closeAdd = () => {
    if (busy) return;
    setAddOpen(false);
  };

  const update = (key) => (event) => {
    const value = event.target.value;
    if (key === 'appId') {
      const app = apps.find((item) => item.id === value);
      setForm((current) => ({ ...current, appId: value, appName: app?.name || '' }));
    } else {
      setForm((current) => ({ ...current, [key]: value }));
    }
  };

  const submitBuild = async (event) => {
    event.preventDefault();
    if (!form.appId) {
      notify('error', 'Application required', 'Add or select an application first.');
      return;
    }
    if (builds.some((item) => item.appId === form.appId && Number(item.versionCode) === Number(form.versionCode))) {
      notify('error', 'Duplicate version code', 'This application already has a build with the same version code. Increase versionCode before sharing another APK.');
      return;
    }
    if (sourceMode === 'link' && !form.downloadUrl.trim()) {
      notify('error', 'Build link required', 'Paste a Firebase App Distribution, Play Internal Testing, Drive or another approved APK link.');
      return;
    }
    if (sourceMode === 'cloudinary' && !file) {
      notify('error', 'APK required', 'Choose an APK file to upload.');
      return;
    }

    setBusy(true);
    setUploadProgress(0);
    try {
      let fileData = {};
      if (sourceMode === 'cloudinary') {
        fileData = await uploadCloudinaryFile({
          file,
          resourceType: 'raw',
          onProgress: setUploadProgress,
        });
      }

      await createBuildRecord({
        ...form,
        ...fileData,
        sourceType: sourceMode,
        downloadUrl: sourceMode === 'link' ? form.downloadUrl : fileData.downloadUrl,
      }, {
        uid: profile.id,
        name: profile.name,
        email: profile.email,
      });

      notify('success', 'Build added', `v${form.versionName} is now ready for the QA workflow.`);
      setAddOpen(false);
      setForm(initialBuild);
      setFile(null);
    } catch (error) {
      const isBlockedApk = /apk|file format|rejected|disabled/i.test(error?.message || '');
      const help = isBlockedApk
        ? ' Cloudinary blocks APK delivery by default. Keep link mode enabled unless Cloudinary has approved APK hosting for your paid account.'
        : '';
      notify('error', 'Build upload failed', `${error.message || 'Unable to save this build.'}${help}`);
    } finally {
      setBusy(false);
      setUploadProgress(0);
    }
  };

  const submitReview = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await reviewBuild(reviewing.id, {
        qaStatus: reviewing.qaStatus,
        releaseStage: reviewing.releaseStage,
        qaNotes: reviewing.qaNotes || '',
      }, { uid: profile.id, name: profile.name });
      notify('success', 'QA result saved', `${reviewing.appName} v${reviewing.versionName} was updated.`);
      setReviewing(null);
    } catch (error) {
      notify('error', 'Unable to save QA result', error.message);
    } finally { setBusy(false); }
  };

  const openBuild = async (build) => {
    try {
      setOpeningId(build.id);
      if (!build.downloadUrl) throw new Error('No build link is attached to this record.');
      window.open(build.downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (error) {
      notify('error', 'Build unavailable', error.message);
    } finally { setOpeningId(''); }
  };

  const remove = async (build) => {
    const extra = build.cloudinaryPublicId
      ? ' The Cloudinary asset is not deleted automatically.'
      : '';
    if (!window.confirm(`Delete build ${build.appName} v${build.versionName}?${extra}`)) return;
    try {
      await deleteBuildRecord(build.id);
      notify('success', 'Build record deleted', 'The build has been removed from the dashboard.');
    } catch (error) { notify('error', 'Delete failed', error.message); }
  };

  return (
    <div className="page-stack">
      <section className="page-toolbar">
        <div><span className="eyebrow">Build delivery pipeline</span><h2>Versions, links and QA history</h2><p>Firebase stores only build metadata and URLs. Binary files stay in your selected delivery service.</p></div>
        {canUploadBuilds && <button className="primary-button" onClick={openAdd} disabled={!apps.length}><Plus size={18} /> Add build</button>}
      </section>

      {!apps.length && canUploadBuilds && (
        <div className="notice-banner warning"><CircleAlert size={20} /><div><strong>Add an application first</strong><p>An administrator must create an application before a build can be registered.</p></div></div>
      )}

      <section className="content-card">
        <div className="filter-row">
          <div className="search-box"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search app, version, developer or issue…" /></div>
          <div className="filter-control"><Filter size={17} /><select value={appFilter} onChange={(e) => setAppFilter(e.target.value)}><option value="all">All applications</option>{apps.map((app) => <option key={app.id} value={app.id}>{app.name}</option>)}</select></div>
          <div className="filter-control"><ShieldCheck size={17} /><select value={qaFilter} onChange={(e) => setQaFilter(e.target.value)}><option value="all">All QA states</option><option value="pending">Pending</option><option value="testing">Testing</option><option value="passed">Passed</option><option value="failed">Failed</option></select></div>
        </div>

        {filtered.length ? (
          <div className="table-wrap build-table">
            <table>
              <thead><tr><th>Application & version</th><th>Build</th><th>Uploaded by</th><th>QA status</th><th>Release stage</th><th>Created</th><th className="actions-column">Actions</th></tr></thead>
              <tbody>
                {filtered.map((build) => (
                  <tr key={build.id}>
                    <td><button className="table-link" onClick={() => setDetails(build)}><strong>{build.appName}</strong><span>v{build.versionName} · code {build.versionCode}</span></button></td>
                    <td><StatusBadge value={build.buildType} type="build" /></td>
                    <td><strong>{build.uploadedByName}</strong><small>{build.uploadedByEmail}</small></td>
                    <td><StatusBadge value={build.qaStatus} type="qa" /></td>
                    <td><StatusBadge value={build.releaseStage} type="stage" /></td>
                    <td>{formatDate(build.createdAt)}</td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-button" onClick={() => openBuild(build)} title={build.sourceType === 'cloudinary' ? 'Download Cloudinary build' : 'Open build link'} disabled={openingId === build.id}>{build.sourceType === 'cloudinary' ? <Download size={17} /> : <ExternalLink size={17} />}</button>
                        {canReviewBuilds && <button className="icon-button qa-action" onClick={() => setReviewing({ ...build })} title="QA review"><CheckCircle2 size={17} /></button>}
                        {isAdmin && <button className="icon-button danger" onClick={() => remove(build)} title="Delete"><Trash2 size={17} /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={PackageOpen} title="No matching builds" description={builds.length ? 'Change the filters or search text.' : 'Add the first build to start your QA history.'} action={canUploadBuilds && apps.length ? <button className="primary-button" onClick={openAdd}><Plus size={18} /> Add build</button> : null} />
        )}
      </section>

      <Modal open={addOpen} onClose={closeAdd} title="Add a new build" subtitle="Register a debug or release APK and send it into QA." width="760px">
        <form className="form-grid" onSubmit={submitBuild}>
          <label className="field-label">Application<select className="standard-input" value={form.appId} onChange={update('appId')} required><option value="">Select application</option>{apps.map((app) => <option key={app.id} value={app.id}>{app.name}</option>)}</select></label>
          <label className="field-label">Build type<select className="standard-input" value={form.buildType} onChange={update('buildType')}><option value="debug">Debug build</option><option value="release">Release build</option></select></label>
          <label className="field-label">Version name<input className="standard-input" value={form.versionName} onChange={update('versionName')} placeholder="1.4.2" required /></label>
          <label className="field-label">Version code<input className="standard-input" type="number" min="1" value={form.versionCode} onChange={update('versionCode')} placeholder="142" required /></label>
          <label className="field-label full">Initial release stage<select className="standard-input" value={form.releaseStage} onChange={update('releaseStage')}><option value="development">Development</option><option value="qa">QA testing</option><option value="release-ready">Release ready</option><option value="released">Released</option></select></label>

          <div className="field-label full">Build source
            <div className="segmented-control">
              <button type="button" className={sourceMode === 'link' ? 'active' : ''} onClick={() => setSourceMode('link')}><Link2 size={17} /> Secure link</button>
              <button type="button" className={sourceMode === 'cloudinary' ? 'active' : ''} onClick={() => setSourceMode('cloudinary')} disabled={!cloudinaryApkUploadEnabled}><UploadCloud size={17} /> Cloudinary APK</button>
            </div>
          </div>

          {sourceMode === 'link' ? (
            <label className="field-label full">APK or distribution link<input className="standard-input" type="url" value={form.downloadUrl} onChange={update('downloadUrl')} placeholder="https://appdistribution.firebase.google.com/..." required /></label>
          ) : (
            <div className="field-label full">
              APK file
              <button type="button" className={`file-drop ${file ? 'has-file' : ''}`} onClick={() => fileInput.current?.click()}>
                <FileArchive size={26} /><span>{file ? file.name : 'Choose an APK file'}</span><small>{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : 'Uploaded as a signed Cloudinary raw asset.'}</small>
              </button>
              <input ref={fileInput} hidden type="file" accept=".apk,application/vnd.android.package-archive" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </div>
          )}

          {!cloudinaryApkUploadEnabled && (
            <div className="inline-help full"><CircleAlert size={18} /><p>Direct Cloudinary APK upload is disabled by default because Cloudinary normally rejects <code>.apk</code> files. Paste an App Distribution, Play Internal Testing, Drive or other approved link. Enable APK mode only after Cloudinary approves it for your account.</p></div>
          )}

          <label className="field-label full">Fixed issues / references<input className="standard-input" value={form.issueRefs} onChange={update('issueRefs')} placeholder="#247, #251, backup permission issue" /></label>
          <label className="field-label full">Release notes<textarea className="standard-input textarea large" value={form.releaseNotes} onChange={update('releaseNotes')} placeholder="What changed, what QA should test, and any known issues…" /></label>

          {busy && sourceMode === 'cloudinary' && <div className="upload-progress full"><div><span>Uploading APK to Cloudinary…</span><strong>{uploadProgress}%</strong></div><div className="progress-track"><span style={{ width: `${uploadProgress}%` }} /></div></div>}

          <div className="form-actions full"><button type="button" className="secondary-button" onClick={closeAdd} disabled={busy}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? 'Saving build…' : 'Add build'}</button></div>
        </form>
      </Modal>

      <Modal open={Boolean(reviewing)} onClose={() => !busy && setReviewing(null)} title="QA review" subtitle={reviewing ? `${reviewing.appName} · v${reviewing.versionName} (${reviewing.buildType})` : ''}>
        {reviewing && <form className="form-grid" onSubmit={submitReview}>
          <label className="field-label">QA status<select className="standard-input" value={reviewing.qaStatus} onChange={(e) => setReviewing((current) => ({ ...current, qaStatus: e.target.value }))}><option value="pending">Pending</option><option value="testing">Testing</option><option value="passed">Passed</option><option value="failed">Failed / reopen</option></select></label>
          <label className="field-label">Release stage<select className="standard-input" value={reviewing.releaseStage} onChange={(e) => setReviewing((current) => ({ ...current, releaseStage: e.target.value }))}><option value="development">Development</option><option value="qa">QA testing</option><option value="release-ready">Release ready</option><option value="released">Released</option><option value="deprecated">Deprecated</option></select></label>
          <label className="field-label full">QA notes<textarea className="standard-input textarea large" value={reviewing.qaNotes || ''} onChange={(e) => setReviewing((current) => ({ ...current, qaNotes: e.target.value }))} placeholder="Devices tested, result, remaining problems and evidence links…" /></label>
          <div className="qa-summary full"><div><span>Uploaded by</span><strong>{reviewing.uploadedByName}</strong></div><div><span>Issues</span><strong>{reviewing.issueRefs || 'None listed'}</strong></div></div>
          <div className="form-actions full"><button type="button" className="secondary-button" onClick={() => setReviewing(null)} disabled={busy}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Save QA result'}</button></div>
        </form>}
      </Modal>

      <Modal open={Boolean(details)} onClose={() => setDetails(null)} title="Build details" subtitle={details ? `${details.appName} v${details.versionName}` : ''}>
        {details && <div className="details-stack">
          <div className="details-grid"><div><span>Version code</span><strong>{details.versionCode}</strong></div><div><span>Build type</span><StatusBadge value={details.buildType} type="build" /></div><div><span>QA status</span><StatusBadge value={details.qaStatus} type="qa" /></div><div><span>Release stage</span><StatusBadge value={details.releaseStage} type="stage" /></div><div><span>Uploaded by</span><strong>{details.uploadedByName}</strong></div><div><span>Uploaded</span><strong>{formatDate(details.createdAt, true)}</strong></div></div>
          <div className="detail-section"><span>Storage source</span><p>{details.sourceType === 'cloudinary' ? 'Cloudinary raw asset' : 'External secure link'}</p></div>
          <div className="detail-section"><span>Issues / references</span><p>{details.issueRefs || 'No issue references were added.'}</p></div>
          <div className="detail-section"><span>Release notes</span><p className="pre-line">{details.releaseNotes || 'No release notes were added.'}</p></div>
          <div className="detail-section"><span>QA notes</span><p className="pre-line">{details.qaNotes || 'This build has not received QA notes yet.'}</p>{details.testedByName && <small>Last reviewed by {details.testedByName} on {formatDate(details.testedAt, true)}</small>}</div>
          <div className="form-actions"><button className="primary-button" onClick={() => openBuild(details)}>{details.sourceType === 'cloudinary' ? <Download size={18} /> : <ExternalLink size={18} />} {details.sourceType === 'cloudinary' ? 'Download APK' : 'Open build link'}</button></div>
        </div>}
      </Modal>
    </div>
  );
}
