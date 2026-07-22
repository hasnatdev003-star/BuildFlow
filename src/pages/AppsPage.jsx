import {
  AppWindow,
  ImagePlus,
  PackagePlus,
  Pencil,
  Plus,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { cloudinaryImageUploadEnabled } from '../firebase';
import { uploadCloudinaryFile } from '../services/cloudinary';
import { createAppRecord, deleteAppRecord, updateAppRecord } from '../services/firestore';
import { formatDate } from '../utils/format';

const blankForm = {
  name: '',
  packageName: '',
  description: '',
  color: '#5b6cff',
  iconUrl: '',
  iconPublicId: '',
  leadDeveloperUid: '',
  leadDeveloperName: '',
};

export default function AppsPage({ apps, builds, users, profile, isAdmin, notify }) {
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [iconFile, setIconFile] = useState(null);
  const [iconPreview, setIconPreview] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const iconInput = useRef(null);

  const activeDevelopers = useMemo(
    () => users.filter((user) => user.status === 'active' && ['developer', 'admin'].includes(user.role)),
    [users],
  );

  const resetIconState = () => {
    if (iconPreview.startsWith('blob:')) URL.revokeObjectURL(iconPreview);
    setIconFile(null);
    setIconPreview('');
    setUploadProgress(0);
  };

  const openCreate = () => {
    resetIconState();
    setForm(blankForm);
    setModal({ type: 'create' });
  };

  const openEdit = (app) => {
    resetIconState();
    setForm({
      name: app.name || '',
      packageName: app.packageName || '',
      description: app.description || '',
      color: app.color || '#5b6cff',
      iconUrl: app.iconUrl || '',
      iconPublicId: app.iconPublicId || '',
      leadDeveloperUid: app.leadDeveloperUid || '',
      leadDeveloperName: app.leadDeveloperName || '',
    });
    setIconPreview(app.iconUrl || '');
    setModal({ type: 'edit', app });
  };

  const closeModal = () => {
    if (busy) return;
    resetIconState();
    setModal(null);
  };

  const update = (key) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
    if (key === 'iconUrl' && !iconFile) setIconPreview(value);
  };

  const chooseIcon = (event) => {
    const next = event.target.files?.[0] || null;
    if (!next) return;
    if (!next.type.startsWith('image/')) {
      notify('error', 'Invalid image', 'Choose a PNG, JPG or WebP image.');
      return;
    }
    if (next.size > 5 * 1024 * 1024) {
      notify('error', 'Image too large', 'Application icons must be 5 MB or smaller.');
      return;
    }
    if (iconPreview.startsWith('blob:')) URL.revokeObjectURL(iconPreview);
    setIconFile(next);
    setIconPreview(URL.createObjectURL(next));
  };

  const clearIcon = () => {
    if (iconPreview.startsWith('blob:')) URL.revokeObjectURL(iconPreview);
    setIconFile(null);
    setIconPreview('');
    setForm((current) => ({ ...current, iconUrl: '', iconPublicId: '' }));
    if (iconInput.current) iconInput.current.value = '';
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setUploadProgress(0);
    try {
      const lead = activeDevelopers.find((user) => user.id === form.leadDeveloperUid);
      let iconData = { iconUrl: form.iconUrl.trim(), iconPublicId: form.iconPublicId || '' };

      if (iconFile) {
        const uploaded = await uploadCloudinaryFile({
          file: iconFile,
          resourceType: 'image',
          onProgress: setUploadProgress,
        });
        iconData = {
          iconUrl: uploaded.downloadUrl,
          iconPublicId: uploaded.cloudinaryPublicId,
        };
      }

      const data = {
        ...form,
        ...iconData,
        leadDeveloperName: lead?.name || '',
      };

      if (modal.type === 'create') await createAppRecord(data, { uid: profile.id, name: profile.name });
      else await updateAppRecord(modal.app.id, data);

      notify('success', modal.type === 'create' ? 'Application added' : 'Application updated', 'The workspace has been refreshed.');
      resetIconState();
      setModal(null);
    } catch (error) {
      notify('error', 'Unable to save application', error.message || 'The application could not be saved.');
    } finally {
      setBusy(false);
      setUploadProgress(0);
    }
  };

  const remove = async (app) => {
    const extra = app.iconPublicId ? ' Its Cloudinary icon is not deleted automatically.' : '';
    if (!window.confirm(`Delete ${app.name}? Build records are not deleted automatically.${extra}`)) return;
    try {
      await deleteAppRecord(app.id);
      notify('success', 'Application removed', `${app.name} was removed from the dashboard.`);
    } catch (error) { notify('error', 'Delete failed', error.message); }
  };

  return (
    <div className="page-stack">
      <section className="page-toolbar">
        <div><span className="eyebrow">Application catalog</span><h2>Manage software products</h2><p>Keep package names, app icons, lead developers and build histories separated by app.</p></div>
        {isAdmin && <button className="primary-button" onClick={openCreate}><Plus size={18} /> Add application</button>}
      </section>

      {apps.length ? (
        <section className="apps-grid">
          {apps.map((app) => {
            const appBuilds = builds.filter((build) => build.appId === app.id);
            const latest = appBuilds[0];
            return (
              <article className="app-card" key={app.id}>
                <div className="app-card-top">
                  <div className={`app-icon-large ${app.iconUrl ? 'has-image' : ''}`} style={{ '--app-color': app.color || '#5b6cff' }}>
                    {app.iconUrl ? <img src={app.iconUrl} alt={`${app.name} icon`} /> : <AppWindow size={24} />}
                  </div>
                  {isAdmin && (
                    <div className="app-actions">
                      <button className="icon-button" onClick={() => openEdit(app)} title="Edit"><Pencil size={17} /></button>
                      <button className="icon-button danger" onClick={() => remove(app)} title="Delete"><Trash2 size={17} /></button>
                    </div>
                  )}
                </div>
                <h3>{app.name}</h3>
                <code className="package-name">{app.packageName}</code>
                <p>{app.description || 'No description added.'}</p>
                <div className="app-metrics">
                  <div><span>Builds</span><strong>{appBuilds.length}</strong></div>
                  <div><span>Latest</span><strong>{latest ? `v${latest.versionName}` : '—'}</strong></div>
                  <div><span>Created</span><strong>{formatDate(app.createdAt)}</strong></div>
                </div>
                <div className="app-owner"><UserRound size={16} /><span>Lead developer</span><strong>{app.leadDeveloperName || 'Not assigned'}</strong></div>
              </article>
            );
          })}
        </section>
      ) : (
        <div className="content-card"><EmptyState icon={PackagePlus} title="No applications added" description="Create your first application before adding build records." action={isAdmin ? <button className="primary-button" onClick={openCreate}><Plus size={18} /> Add application</button> : null} /></div>
      )}

      <Modal open={Boolean(modal)} onClose={closeModal} title={modal?.type === 'edit' ? 'Edit application' : 'Add application'} subtitle="Create a separate build stream for this Android app.">
        <form className="form-grid" onSubmit={save}>
          <label className="field-label full">Application name<input className="standard-input" value={form.name} onChange={update('name')} placeholder="Calculator Notepad" required /></label>
          <label className="field-label full">Package name<input className="standard-input" value={form.packageName} onChange={update('packageName')} placeholder="com.company.calculatornotepad" required /></label>
          <label className="field-label full">Description<textarea className="standard-input textarea" value={form.description} onChange={update('description')} placeholder="Brief internal description of this product" /></label>

          <div className="field-label full">Application icon
            <div className="app-icon-editor">
              <div className={`app-icon-preview ${iconPreview ? 'has-image' : ''}`} style={{ '--app-color': form.color || '#5b6cff' }}>
                {iconPreview ? <img src={iconPreview} alt="Application icon preview" /> : <AppWindow size={26} />}
              </div>
              <div className="app-icon-editor-actions">
                <button type="button" className="secondary-button" onClick={() => iconInput.current?.click()} disabled={!cloudinaryImageUploadEnabled || busy}><ImagePlus size={17} /> Upload to Cloudinary</button>
                {iconPreview && <button type="button" className="text-button danger-text" onClick={clearIcon} disabled={busy}><X size={16} /> Remove</button>}
                <small>{cloudinaryImageUploadEnabled ? 'PNG, JPG or WebP · maximum 5 MB' : 'Cloudinary image upload is disabled. You can paste an image URL below.'}</small>
              </div>
            </div>
            <input ref={iconInput} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseIcon} />
          </div>

          <label className="field-label full">Icon URL (optional)<input className="standard-input" type="url" value={form.iconUrl} onChange={update('iconUrl')} placeholder="https://res.cloudinary.com/..." disabled={Boolean(iconFile)} /></label>
          <label className="field-label">Accent color<input className="color-input" type="color" value={form.color} onChange={update('color')} /></label>
          <label className="field-label">Lead developer<select className="standard-input" value={form.leadDeveloperUid} onChange={update('leadDeveloperUid')}><option value="">Not assigned</option>{activeDevelopers.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select></label>

          {busy && iconFile && <div className="upload-progress full"><div><span>Uploading icon to Cloudinary…</span><strong>{uploadProgress}%</strong></div><div className="progress-track"><span style={{ width: `${uploadProgress}%` }} /></div></div>}

          <div className="form-actions full"><button type="button" className="secondary-button" onClick={closeModal} disabled={busy}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Save application'}</button></div>
        </form>
      </Modal>
    </div>
  );
}
