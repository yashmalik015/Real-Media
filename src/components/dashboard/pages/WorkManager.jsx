import { useState } from 'react';
import { Plus, Trash2, Edit3, ExternalLink, X, Save, Eye, EyeOff } from 'lucide-react';
import { api, getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../../api.js';

const WORK_CATEGORIES = [
  'Websites',
  'Web Applications',
  'Mobile Applications',
  'SaaS',
  'AI & Automation',
  'Games',
  'Video Production',
  'VFX & Motion Graphics',
  '3D & CGI',
  'Other Creative Projects',
];

const INITIAL_WORK = {
  title: '',
  category: 'Websites',
  description: '',
  caseStudy: '',
  tools: '',
  liveUrl: '',
  driveLink: '',
  completionDate: '',
  projectStatus: 'Completed',
  published: true,
};

export function WorkManager({ portfolio = [], onLoad, showToast, onPortfolioChanged }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_WORK);
  const [coverFile, setCoverFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_WORK);
    setCoverFile(null);
    setVideoFile(null);
    setGalleryFiles([]);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      title: item.title || '',
      category: item.category || 'Websites',
      description: item.description || '',
      caseStudy: item.caseStudy || '',
      tools: Array.isArray(item.tools) ? item.tools.join(', ') : '',
      liveUrl: item.liveUrl || '',
      driveLink: isGoogleDriveUrl(item.mediaUrl || '') ? item.mediaUrl : '',
      completionDate: item.completionDate || '',
      projectStatus: item.projectStatus || 'Completed',
      published: item.published !== false,
    });
    setCoverFile(null);
    setVideoFile(null);
    setGalleryFiles([]);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      if (showToast) showToast('Project title and short description are required.');
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('category', form.category);
      fd.append('service', form.category);
      fd.append('description', form.description.trim());
      fd.append('caseStudy', form.caseStudy.trim());
      fd.append('tools', JSON.stringify(form.tools.split(',').map((s) => s.trim()).filter(Boolean)));
      fd.append('liveUrl', form.liveUrl.trim());
      fd.append('driveLink', form.driveLink.trim());
      fd.append('completionDate', form.completionDate.trim());
      fd.append('projectStatus', form.projectStatus);
      fd.append('published', String(form.published));
      if (coverFile) fd.append('thumbnail', coverFile);
      if (videoFile) fd.append('media', videoFile);
      galleryFiles.forEach((gf) => fd.append('gallery', gf));

      if (editing) {
        await api.updatePortfolio(editing.id, fd);
        if (showToast) showToast('Work case study updated.');
      } else {
        await api.addPortfolioFull(fd);
        if (showToast) showToast('Work project added to portfolio.');
      }
      setModalOpen(false);
      if (onLoad) await onLoad();
      if (onPortfolioChanged) await onPortfolioChanged();
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.title}" from Work portfolio?`)) return;
    try {
      await api.deletePortfolio(item.id);
      if (showToast) showToast('Work project deleted.');
      if (onLoad) await onLoad();
      if (onPortfolioChanged) await onPortfolioChanged();
    } catch (err) {
      if (showToast) showToast(err.message || 'Delete failed.');
    }
  };

  const handleTogglePublished = async (item) => {
    try {
      const fd = new FormData();
      fd.append('published', String(item.published === false));
      await api.updatePortfolio(item.id, fd);
      if (showToast) showToast(item.published === false ? 'Work published.' : 'Work unpublished.');
      if (onLoad) await onLoad();
      if (onPortfolioChanged) await onPortfolioChanged();
    } catch (err) {
      if (showToast) showToast(err.message || 'Toggle failed.');
    }
  };

  const filtered = (portfolio || []).filter((item) => {
    const matchesCat = categoryFilter === 'All' || item.category === categoryFilter;
    const q = search.toLowerCase().trim();
    const matchesQ = !q || (item.title || '').toLowerCase().includes(q) || (item.description || '').toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.15em' }}>
            PORTFOLIO CMS // WORK ≠ PRODUCTS
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.9rem', fontFamily: "'Bebas Neue', sans-serif", color: '#fff' }}>
            WORK &amp; CASE STUDIES ({portfolio.length})
          </h2>
        </div>

        <button
          type="button"
          onClick={openCreate}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 18px', borderRadius: 8, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
        >
          <Plus size={16} /> Add Work Case Study
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search portfolio projects..."
          style={{ flex: 1, minWidth: 200, padding: '9px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: '#0A0A0D', color: '#fff' }}
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: '#0A0A0D', color: '#fff' }}
        >
          <option value="All">All Categories</option>
          {WORK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
        {filtered.map((item) => {
          const thumb = item.thumbnailUrl || item.mediaUrl;
          return (
            <div key={item.id} style={{ borderRadius: 10, overflow: 'hidden', background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column' }}>
              <div style={{ aspectRatio: '16 / 9', background: '#07070A' }}>
                {thumb && !(/\.(mp4|webm|mov)(\?|$)/i.test(thumb)) ? (
                  <img
                    src={isGoogleDriveUrl(thumb) ? getGoogleDriveThumbnailUrl(thumb) : mediaUrl(thumb)}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : null}
              </div>
              <div style={{ padding: 16, flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem' }}>
                  <span style={{ color: '#FF174F', fontFamily: 'monospace' }}>{item.category}</span>
                  <span style={{ color: item.published === false ? '#FBBF24' : '#34D399', fontFamily: 'monospace' }}>
                    {item.published === false ? 'DRAFT' : 'PUBLISHED'}
                  </span>
                </div>
                <h3 style={{ margin: 0, color: '#fff', fontSize: '1.08rem' }}>{item.title}</h3>
                <p style={{ margin: 0, color: '#92929B', fontSize: '0.82rem', flex: 1 }}>
                  {item.description?.slice(0, 100)}
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" onClick={() => openEdit(item)} style={{ background: '#16161D', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 6, color: '#fff', padding: '6px 10px', fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Edit3 size={12} /> Edit
                    </button>
                    <button type="button" onClick={() => handleTogglePublished(item)} style={{ background: '#16161D', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 6, color: '#D4D4DC', padding: '6px 10px', fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      {item.published === false ? <Eye size={12} /> : <EyeOff size={12} />}
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    {item.liveUrl && (
                      <a href={item.liveUrl} target="_blank" rel="noreferrer" style={{ color: '#92929B' }}><ExternalLink size={14} /></a>
                    )}
                    <button type="button" onClick={() => handleDelete(item)} style={{ background: 'none', border: 'none', color: '#92929B', cursor: 'pointer' }}><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(3,3,6,0.88)', display: 'grid', placeItems: 'center', padding: 20, overflowY: 'auto' }}
          onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}
        >
          <form onSubmit={handleSave} style={{ width: '100%', maxWidth: 680, background: '#09090D', border: '1px solid rgba(255,23,79,0.35)', borderRadius: 12, padding: 26, display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, color: '#fff' }}>{editing ? 'Edit Work Project' : 'Publish New Work Project'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} style={{ background: '#111116', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 6, color: '#fff', padding: 6, cursor: 'pointer' }}><X size={16} /></button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>PROJECT TITLE *</label>
                <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>CATEGORY *</label>
                <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}>
                  {WORK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>SHORT DESCRIPTION *</label>
              <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} required style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>DETAILED CASE STUDY</label>
              <textarea value={form.caseStudy} onChange={(e) => setForm((f) => ({ ...f, caseStudy: e.target.value }))} rows={4} placeholder="Challenge, engineering architecture, execution, and measurable outcomes..." style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>TOOLS / TECH STACK (COMMA-SEPARATED)</label>
                <input value={form.tools} onChange={(e) => setForm((f) => ({ ...f, tools: e.target.value }))} placeholder="React, Node.js, Three.js, Blender" style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>LIVE WEBSITE / DEMO URL</label>
                <input value={form.liveUrl} onChange={(e) => setForm((f) => ({ ...f, liveUrl: e.target.value }))} placeholder="https://..." style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>COMPLETION DATE</label>
                <input value={form.completionDate} onChange={(e) => setForm((f) => ({ ...f, completionDate: e.target.value }))} placeholder="e.g. Oct 2026" style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>PROJECT STATUS</label>
                <input value={form.projectStatus} onChange={(e) => setForm((f) => ({ ...f, projectStatus: e.target.value }))} style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>VISIBILITY</label>
                <select value={form.published ? 'true' : 'false'} onChange={(e) => setForm((f) => ({ ...f, published: e.target.value === 'true' }))} style={{ width: '100%', padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}>
                  <option value="true">Published</option>
                  <option value="false">Draft (Hidden)</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>COVER IMAGE FILE</label>
                <input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} style={{ color: '#92929B', fontSize: '0.78rem' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>DEMO VIDEO FILE OR DRIVE LINK</label>
                <input type="file" accept="video/*" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} style={{ color: '#92929B', fontSize: '0.78rem', marginBottom: 4 }} />
                <input value={form.driveLink} onChange={(e) => setForm((f) => ({ ...f, driveLink: e.target.value }))} placeholder="Or Google Drive preview URL" style={{ width: '100%', padding: 7, borderRadius: 5, background: '#111116', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '0.78rem', boxSizing: 'border-box' }} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: 4, fontSize: '0.68rem', fontFamily: 'monospace', color: '#92929B' }}>GALLERY IMAGES (OPTIONAL MULTIPLE)</label>
              <input type="file" accept="image/*" multiple onChange={(e) => setGalleryFiles(Array.from(e.target.files || []).slice(0, 6))} style={{ color: '#92929B', fontSize: '0.78rem' }} />
            </div>

            <button type="submit" disabled={saving} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '11px 18px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
              <Save size={15} /> {saving ? 'Saving...' : 'Save Work Case Study'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
