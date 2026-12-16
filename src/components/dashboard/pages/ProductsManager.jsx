import { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  Video,
  Globe,
  Smartphone,
  Cpu,
  Clapperboard,
  Layers,
  UploadCloud,
  Play,
  Cloud,
  X,
} from 'lucide-react';
import { GlassModal } from '../ui/GlassModal.jsx';
import { GoogleDriveConnectCard } from '../ui/GoogleDriveConnectCard.jsx';
import { playClickSound, playHoverSound } from '../../../utils/audio.js';
import { api, mediaUrl, isGoogleDriveUrl, extractGoogleDriveId, getGoogleDriveThumbnailUrl } from '../../../api.js';
import { FuturisticVideoPlayer } from '../../ui/FuturisticVideoPlayer.jsx';
import { formatProductPriceDisplay } from '../../../utils/productPricing.js';

const DIVISIONS = [
  { id: 'software', label: 'Software', icon: Layers },
  { id: 'hardware', label: 'Hardware', icon: Cpu },
  { id: 'creative', label: 'Creative', icon: Clapperboard },
];

const STATUSES = ['Live', 'Beta', 'In Development', 'Concept'];

const INITIAL_FORM = {
  name: '',
  division: 'software',
  subGroup: '',
  category: '',
  status: 'Live',
  tagline: '',
  description: '',
  features: '',
  techStack: '',
  docsUrl: '',
  pricingType: 'starting_from',
  price: '',
  originalPrice: '',
  plusSuffix: false,
  billingCycle: 'one_time',
  gstNote: 'Exclusive of 18% GST',
  packages: [],
  published: true,
  productUrl: '',
  appStoreUrl: '',
  playStoreUrl: '',
  videoUrl: '',
  thumbnailUrl: '',
  featured: false,
};

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 8,
  backgroundColor: '#0A0A0E',
  border: '1px solid rgba(255,255,255,0.14)',
  color: '#FFFFFF',
  fontSize: '0.88rem',
  outline: 'none',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.72rem',
  fontFamily: "'JetBrains Mono', monospace",
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'rgba(255,255,255,0.72)',
  marginBottom: 6,
};

export function ProductsManager({ products = [], onLoad, showToast, onProductsChanged }) {
  const [search, setSearch] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [previewVideo, setPreviewVideo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [form, setForm] = useState(INITIAL_FORM);
  const [videoFile, setVideoFile] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [storageStatus, setStorageStatus] = useState(null);
  const [showDriveSetup, setShowDriveSetup] = useState(false);
  const [requireDriveUpload, setRequireDriveUpload] = useState(true);

  useEffect(() => {
    api.getStorageStatus().then((s) => setStorageStatus(s)).catch(() => {});
  }, []);

  const openCreateModal = () => {
    playClickSound();
    setEditingItem(null);
    setForm(INITIAL_FORM);
    setVideoFile(null);
    setThumbnailFile(null);
    setUploadProgress(0);
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    playClickSound();
    setEditingItem(item);
    const p = item.pricing || {};
    const rawType = p.type || item.pricingType || (Number(p.currentPrice || item.price) > 0 ? 'starting_from' : 'custom_quote');
    const normalizedType = rawType === 'custom' ? 'custom_quote' : rawType;
    const rawCurrentPrice = p.currentPrice !== undefined && p.currentPrice !== null && Number(p.currentPrice) > 0
      ? String(p.currentPrice)
      : (item.price ? String(item.price).replace(/[^0-9.]/g, '') : '');
    const rawTech = Array.isArray(item.technologies) && item.technologies.length > 0
      ? item.technologies
      : (Array.isArray(item.techStack) ? item.techStack : []);
    const rawPackages = Array.isArray(p.packages) && p.packages.length > 0
      ? p.packages
      : (Array.isArray(item.plans) ? item.plans : []);
    setForm({
      name: item.name || item.title || '',
      division: item.division || 'software',
      subGroup: item.subGroup || '',
      category: item.category || '',
      status: item.status || 'Live',
      tagline: item.subtitle || item.tagline || '',
      description: item.description || item.shortDescription || '',
      features: Array.isArray(item.features) ? item.features.join(', ') : '',
      techStack: rawTech.join(', '),
      docsUrl: item.docsUrl || '',
      pricingType: normalizedType,
      price: rawCurrentPrice === '0' ? '' : rawCurrentPrice,
      originalPrice: p.originalPrice ? String(p.originalPrice) : '',
      plusSuffix: Boolean(p.plusSuffix),
      billingCycle: p.billingCycle || 'one_time',
      gstNote: p.gstNote ?? 'Exclusive of 18% GST',
      packages: rawPackages.map((pk) => ({
        name: pk.name || '',
        price: pk.price || '',
        description: pk.description || '',
        features: Array.isArray(pk.features) ? pk.features : [],
      })),
      published: item.published !== false && item.publishStatus !== 'draft' && item.publishStatus !== 'archived',
      productUrl: item.productUrl || '',
      appStoreUrl: item.appStoreUrl || '',
      playStoreUrl: item.playStoreUrl || '',
      videoUrl: item.videoUrl || '',
      thumbnailUrl: item.thumbnail || item.thumbnailUrl || '',
      featured: Boolean(item.featured),
    });
    setVideoFile(null);
    setThumbnailFile(null);
    setUploadProgress(0);
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!form.name.trim()) {
      showToast('Product name is required.');
      return;
    }
    const trimmedVideoUrl = form.videoUrl.trim();
    if (!videoFile && trimmedVideoUrl && isGoogleDriveUrl(trimmedVideoUrl) && !extractGoogleDriveId(trimmedVideoUrl)) {
      showToast('Please paste a Google Drive video file link (/file/d/...), not a folder link.');
      return;
    }
    setLoading(true);
    setUploadProgress(0);

    try {
      let resolvedVideoUrl = trimmedVideoUrl;
      let resolvedThumbUrl = form.thumbnailUrl.trim();
      let useMultipartVideo = false;

      if (videoFile) {
        try {
          const chunked = await api.uploadFileInChunks(videoFile, {
            folder: 'products/videos',
            requireDrive: Boolean(requireDriveUpload),
            onProgress: (pct) => setUploadProgress(pct),
          });
          if (chunked?.url) {
            resolvedVideoUrl = chunked.url;
            if (chunked.thumbnailUrl && !resolvedThumbUrl) {
              resolvedThumbUrl = chunked.thumbnailUrl;
            }
          } else {
            useMultipartVideo = true;
          }
        } catch (chunkErr) {
          if (requireDriveUpload || /google drive/i.test(chunkErr?.message || '')) {
            throw chunkErr;
          }
          // Fallback to direct multipart upload only when Google Drive strict mode is unchecked
          useMultipartVideo = true;
        }
      }

      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('title', form.name.trim());
      fd.append('division', form.division);
      fd.append('subGroup', form.subGroup.trim());
      fd.append('category', form.category.trim());
      fd.append('status', form.status);
      fd.append('tagline', form.tagline.trim());
      fd.append('subtitle', form.tagline.trim());
      fd.append('description', form.description.trim());
      const featArr = form.features
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      fd.append('features', JSON.stringify(featArr));
      const stackArr = form.techStack
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      fd.append('techStack', JSON.stringify(stackArr));
      fd.append('technologies', JSON.stringify(stackArr));
      fd.append('docsUrl', form.docsUrl.trim());
      const normalizedPricingType = form.pricingType === 'custom' ? 'custom_quote' : (form.pricingType || 'custom_quote');
      const numericPrice = normalizedPricingType === 'custom_quote'
        ? 0
        : (Number(String(form.price || '').replace(/[^0-9.]/g, '')) || 0);
      const numericOrig = normalizedPricingType === 'custom_quote'
        ? null
        : (Number(String(form.originalPrice || '').replace(/[^0-9.]/g, '')) || null);
      const pricingPayload = {
        ...(editingItem?.pricing || {}),
        type: normalizedPricingType,
        currency: 'INR',
        currentPrice: numericPrice,
        originalPrice: numericOrig,
        plusSuffix: Boolean(form.plusSuffix),
        billingCycle: form.billingCycle || 'one_time',
        gstNote: form.gstNote.trim(),
        packages: Array.isArray(form.packages) ? form.packages : (editingItem?.pricing?.packages || []),
      };
      fd.append('pricing', JSON.stringify(pricingPayload));
      fd.append('pricingType', normalizedPricingType);
      fd.append('price', numericPrice > 0 ? String(numericPrice) : '0');
      fd.append('publishStatus', form.published !== false ? 'published' : 'draft');
      fd.append('published', String(form.published !== false));
      fd.append('productUrl', form.productUrl.trim());
      fd.append('appStoreUrl', form.appStoreUrl.trim());
      fd.append('playStoreUrl', form.playStoreUrl.trim());
      fd.append('videoUrl', resolvedVideoUrl);
      fd.append('thumbnailUrl', typeof resolvedThumbUrl === 'string' ? resolvedThumbUrl : form.thumbnailUrl.trim());
      fd.append('featured', String(Boolean(form.featured)));
      if (requireDriveUpload) fd.append('requireDrive', 'true');

      if (useMultipartVideo && videoFile) fd.append('video', videoFile);
      if (thumbnailFile) fd.append('thumbnail', thumbnailFile);

      if (editingItem) {
        await api.updateProduct(editingItem.id, fd);
        showToast('Product updated on live website.');
      } else {
        await api.createProduct(fd);
        showToast('Product created & published to live website.');
      }

      setIsModalOpen(false);
      setEditingItem(null);
      setForm(INITIAL_FORM);
      setVideoFile(null);
      setThumbnailFile(null);
      setUploadProgress(0);

      if (onLoad) await onLoad();
      if (onProductsChanged) await onProductsChanged();
    } catch (err) {
      showToast(err.message || 'Failed to save product.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete product "${item.name}"? This removes it from the public website.`)) {
      return;
    }
    try {
      await api.deleteProduct(item.id);
      showToast('Product deleted.');
      if (onLoad) await onLoad();
      if (onProductsChanged) await onProductsChanged();
    } catch (err) {
      showToast(err.message || 'Failed to delete product.');
    }
  };

  const filtered = (products || []).filter((item) => {
    const matchesDiv = divisionFilter === 'all' || (item.division || 'software') === divisionFilter;
    const matchesSearch =
      !search.trim() ||
      item.name?.toLowerCase().includes(search.toLowerCase()) ||
      item.category?.toLowerCase().includes(search.toLowerCase()) ||
      item.tagline?.toLowerCase().includes(search.toLowerCase());
    return matchesDiv && matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header Row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <div>
          <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '2.2rem', letterSpacing: '0.06em', margin: 0, color: '#FFFFFF' }}>
            PRODUCTS CMS <span style={{ color: '#FF174F' }}>({products.length})</span>
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'rgba(255,255,255,0.62)' }}>
            Manage real Assets Weber software, hardware &amp; creative products with Product URLs, App Store / Play Store links, and UI demo videos.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          onMouseEnter={playHoverSound}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 20px',
            borderRadius: 10,
            background: 'linear-gradient(135deg, #FF174F, #B90E36)',
            border: '1px solid rgba(255,255,255,0.16)',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(255, 23, 79, 0.35)',
          }}
        >
          <Plus size={16} />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 16,
          borderRadius: 12,
          backgroundColor: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            onClick={() => setDivisionFilter('all')}
            style={{
              padding: '7px 14px',
              borderRadius: 6,
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.72rem',
              fontWeight: 600,
              cursor: 'pointer',
              backgroundColor: divisionFilter === 'all' ? '#FF174F' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${divisionFilter === 'all' ? '#FF174F' : 'rgba(255,255,255,0.12)'}`,
              color: '#FFFFFF',
            }}
          >
            ALL ({products.length})
          </button>
          {DIVISIONS.map((d) => {
            const active = divisionFilter === d.id;
            const count = products.filter((p) => (p.division || 'software') === d.id).length;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setDivisionFilter(d.id)}
                style={{
                  padding: '7px 14px',
                  borderRadius: 6,
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: active ? '#FF174F' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${active ? '#FF174F' : 'rgba(255,255,255,0.12)'}`,
                  color: '#FFFFFF',
                }}
              >
                {d.label.toUpperCase()} ({count})
              </button>
            );
          })}
        </div>

        <div style={{ position: 'relative', minWidth: 240, flex: '0 1 320px' }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.45)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            style={{ ...inputStyle, paddingLeft: 36 }}
          />
        </div>
      </div>

      {/* Product Cards Grid */}
      {filtered.length === 0 ? (
        <div
          style={{
            padding: '56px 24px',
            textAlign: 'center',
            borderRadius: 16,
            border: '1px dashed rgba(255,255,255,0.14)',
            color: 'rgba(255,255,255,0.58)',
          }}
        >
          <Layers size={32} color="#FF174F" style={{ marginBottom: 12 }} />
          <div style={{ fontSize: '1.05rem', fontWeight: 600, color: '#FFFFFF', marginBottom: 6 }}>
            No products added yet
          </div>
          <p style={{ margin: '0 0 18px', fontSize: '0.86rem' }}>
            Upload your first Software, Hardware, or Creative product with UI demo video and store links.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            style={{
              padding: '10px 18px',
              borderRadius: 8,
              backgroundColor: 'rgba(255, 23, 79, 0.16)',
              border: '1px solid #FF174F',
              color: '#FFFFFF',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            + Upload Product
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 18 }}>
          {filtered.map((item) => {
            const thumb = item.thumbnail
              ? isGoogleDriveUrl(item.thumbnail)
                ? getGoogleDriveThumbnailUrl(item.thumbnail, 'w720')
                : mediaUrl(item.thumbnail)
              : isGoogleDriveUrl(item.videoUrl)
              ? getGoogleDriveThumbnailUrl(item.videoUrl, 'w720')
              : '';

            return (
              <div
                key={item.id}
                style={{
                  borderRadius: 14,
                  overflow: 'hidden',
                  backgroundColor: 'rgba(18, 18, 26, 0.85)',
                  border: '1px solid rgba(255,255,255,0.09)',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {/* Media / UI Video Preview Header */}
                <div style={{ position: 'relative', aspectRatio: '16 / 9', backgroundColor: '#050508', overflow: 'hidden' }}>
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={item.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : item.videoUrl && !isGoogleDriveUrl(item.videoUrl) ? (
                    <video
                      src={mediaUrl(item.videoUrl)}
                      muted
                      playsInline
                      preload="metadata"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : null}

                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(5,5,8,0.9), transparent 55%)' }} />

                  <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 6 }}>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: 4,
                        backgroundColor: 'rgba(5,5,8,0.86)',
                        border: '1px solid rgba(255,23,79,0.45)',
                        color: '#FF174F',
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '0.62rem',
                        textTransform: 'uppercase',
                      }}
                    >
                      {item.division || 'software'}
                    </span>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: 4,
                        backgroundColor: 'rgba(5,5,8,0.86)',
                        border: '1px solid rgba(255,255,255,0.14)',
                        color: '#FFFFFF',
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '0.62rem',
                      }}
                    >
                      {item.status || 'Live'}
                    </span>
                  </div>

                  {item.videoUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewVideo(item)}
                      aria-label={`Preview UI video for ${item.name}`}
                      style={{
                        position: 'absolute',
                        bottom: 10,
                        right: 10,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 12px',
                        borderRadius: 999,
                        backgroundColor: '#FF174F',
                        border: 'none',
                        color: '#FFFFFF',
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '0.64rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Play size={11} fill="currentColor" />
                      <span>UI VIDEO</span>
                    </button>
                  )}
                </div>

                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                  <div>
                    {item.category && (
                      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.64rem', color: '#92929B', textTransform: 'uppercase' }}>
                        {item.category}
                      </div>
                    )}
                    <h3 style={{ margin: '2px 0 4px', fontSize: '1.1rem', color: '#FFFFFF', fontWeight: 700 }}>
                      {item.name}
                    </h3>
                    {(() => {
                      const pInfo = formatProductPriceDisplay(item);
                      return (
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
                          <strong style={{ color: '#FF7096', fontSize: '0.96rem' }}>{pInfo.main}</strong>
                          {pInfo.compareAt && (
                            <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.78rem', textDecoration: 'line-through' }}>
                              {pInfo.compareAt}
                            </span>
                          )}
                          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.66rem', color: 'rgba(255,255,255,0.55)' }}>
                            {pInfo.label}
                          </span>
                        </div>
                      );
                    })()}
                    {(item.tagline || item.subtitle || item.description) && (
                      <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.45, color: 'rgba(255,255,255,0.68)' }}>
                        {item.tagline || item.subtitle || item.description}
                      </p>
                    )}
                  </div>

                  {/* Store & Product Links Summary */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 'auto', paddingTop: 6 }}>
                    {item.productUrl && (
                      <a
                        href={item.productUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '4px 9px',
                          borderRadius: 4,
                          backgroundColor: 'rgba(255,255,255,0.06)',
                          border: '1px solid rgba(255,255,255,0.14)',
                          color: '#FFFFFF',
                          fontSize: '0.7rem',
                          textDecoration: 'none',
                        }}
                      >
                        <Globe size={11} />
                        <span>Product URL</span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                    {item.appStoreUrl && (
                      <a
                        href={item.appStoreUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '4px 9px',
                          borderRadius: 4,
                          backgroundColor: 'rgba(255,255,255,0.06)',
                          border: '1px solid rgba(255,255,255,0.14)',
                          color: '#FFFFFF',
                          fontSize: '0.7rem',
                          textDecoration: 'none',
                        }}
                      >
                        <Smartphone size={11} />
                        <span>App Store</span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                    {item.playStoreUrl && (
                      <a
                        href={item.playStoreUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '4px 9px',
                          borderRadius: 4,
                          backgroundColor: 'rgba(255,255,255,0.06)',
                          border: '1px solid rgba(255,255,255,0.14)',
                          color: '#FFFFFF',
                          fontSize: '0.7rem',
                          textDecoration: 'none',
                        }}
                      >
                        <Smartphone size={11} />
                        <span>Play Store</span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>

                  {/* Admin Actions */}
                  <div style={{ display: 'flex', gap: 8, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12 }}>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      style={{
                        flex: 1,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        padding: '8px 12px',
                        borderRadius: 6,
                        backgroundColor: 'rgba(255,255,255,0.06)',
                        border: '1px solid rgba(255,255,255,0.14)',
                        color: '#FFFFFF',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Edit3 size={13} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '8px 12px',
                        borderRadius: 6,
                        backgroundColor: 'rgba(255, 23, 79, 0.12)',
                        border: '1px solid rgba(255, 23, 79, 0.35)',
                        color: '#FF174F',
                        cursor: 'pointer',
                      }}
                      aria-label={`Delete ${item.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <GlassModal
        isOpen={isModalOpen}
        onClose={() => !loading && setIsModalOpen(false)}
        title={editingItem ? `Edit Product — ${editingItem.name}` : 'Add Product to Website'}
        maxWidth={760}
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <div>
              <label style={labelStyle}>Product Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Assets Weber App"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Division *</label>
              <select
                value={form.division}
                onChange={(e) => setForm((f) => ({ ...f, division: e.target.value }))}
                style={inputStyle}
              >
                <option value="software">Software</option>
                <option value="hardware">Hardware</option>
                <option value="creative">Creative</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
            <div>
              <label style={labelStyle}>Category / Platform</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="e.g. Mobile App, Web App, Embedded Device"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                style={inputStyle}
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={labelStyle}>Short Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
              placeholder="Concise one-line summary shown under the title"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Explain what this product does and who it is built for..."
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          <div>
            <label style={labelStyle}>Key Features (comma separated)</label>
            <input
              type="text"
              value={form.features}
              onChange={(e) => setForm((f) => ({ ...f, features: e.target.value }))}
              placeholder="e.g. Offline sync, AI assistant, Cloud dashboard"
              style={inputStyle}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
            <div>
              <label style={labelStyle}>Tech Stack (comma separated)</label>
              <input
                type="text"
                value={form.techStack}
                onChange={(e) => setForm((f) => ({ ...f, techStack: e.target.value }))}
                placeholder="React, Node.js, WebGL"
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Publish Status</label>
              <select
                value={form.published ? 'true' : 'false'}
                onChange={(e) => setForm((f) => ({ ...f, published: e.target.value === 'true' }))}
                style={inputStyle}
              >
                <option value="true">Published</option>
                <option value="false">Draft (Unpublished)</option>
              </select>
            </div>
          </div>

          {/* Pricing Configuration Box */}
          <div
            style={{
              padding: 14,
              borderRadius: 10,
              backgroundColor: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.1)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.72rem', fontWeight: 700, color: '#FF7096', letterSpacing: '0.08em' }}>
              PRICING CONFIGURATION
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Pricing Mode</label>
                <select
                  value={form.pricingType}
                  onChange={(e) => setForm((f) => ({ ...f, pricingType: e.target.value }))}
                  style={inputStyle}
                >
                  <option value="starting_from">Starting From (INR)</option>
                  <option value="fixed">Fixed Price (INR)</option>
                  <option value="custom_quote">Custom Quote</option>
                </select>
              </div>

              {form.pricingType !== 'custom_quote' && (
                <>
                  <div>
                    <label style={labelStyle}>Current Price (INR)</label>
                    <input
                      type="number"
                      min="0"
                      value={form.price}
                      onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                      placeholder="e.g. 14999"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Original Price (Optional)</label>
                    <input
                      type="number"
                      min="0"
                      value={form.originalPrice}
                      onChange={(e) => setForm((f) => ({ ...f, originalPrice: e.target.value }))}
                      placeholder="e.g. 19999"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Billing Cycle</label>
                    <select
                      value={form.billingCycle}
                      onChange={(e) => setForm((f) => ({ ...f, billingCycle: e.target.value }))}
                      style={inputStyle}
                    >
                      <option value="one_time">One-Time Build</option>
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            {form.pricingType !== 'custom_quote' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, alignItems: 'center' }}>
                <div>
                  <label style={labelStyle}>GST / Pricing Note</label>
                  <input
                    type="text"
                    value={form.gstNote}
                    onChange={(e) => setForm((f) => ({ ...f, gstNote: e.target.value }))}
                    placeholder="Exclusive of 18% GST"
                    style={inputStyle}
                  />
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, paddingTop: 18, fontSize: '0.82rem', color: 'rgba(255,255,255,0.82)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.plusSuffix)}
                    onChange={(e) => setForm((f) => ({ ...f, plusSuffix: e.target.checked }))}
                  />
                  Show &quot;+&quot; suffix (e.g. ₹99,999+)
                </label>
              </div>
            )}

            {Array.isArray(form.packages) && form.packages.length > 0 && (
              <div style={{ paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ ...labelStyle, marginBottom: 8 }}>Package Tiers ({form.packages.length})</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                  {form.packages.map((pk, idx) => (
                    <div key={idx} style={{ padding: 10, borderRadius: 8, backgroundColor: '#0A0A0E', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <input
                        type="text"
                        value={pk.name}
                        onChange={(e) => setForm((f) => ({
                          ...f,
                          packages: f.packages.map((itemPk, i) => (i === idx ? { ...itemPk, name: e.target.value } : itemPk)),
                        }))}
                        placeholder="Tier Name"
                        style={{ ...inputStyle, padding: '6px 9px', fontSize: '0.8rem' }}
                      />
                      <input
                        type="text"
                        value={pk.price}
                        onChange={(e) => setForm((f) => ({
                          ...f,
                          packages: f.packages.map((itemPk, i) => (i === idx ? { ...itemPk, price: e.target.value } : itemPk)),
                        }))}
                        placeholder="e.g. ₹14,999"
                        style={{ ...inputStyle, padding: '6px 9px', fontSize: '0.8rem' }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {form.division === 'creative' && (
            <div>
              <label style={labelStyle}>Creative Track</label>
              <select
                value={form.subGroup}
                onChange={(e) => setForm((f) => ({ ...f, subGroup: e.target.value }))}
                style={inputStyle}
              >
                <option value="">General Creative</option>
                <option value="games">Games &amp; Interactive Experiences</option>
                <option value="visual-workspace">Visual Workspace Tooling</option>
              </select>
            </div>
          )}

          {/* Product URL + App Store + Play Store */}
          <div
            style={{
              padding: 14,
              borderRadius: 10,
              backgroundColor: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.09)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 12,
            }}
          >
            <div>
              <label style={labelStyle}>Product URL / Website</label>
              <input
                type="url"
                value={form.productUrl}
                onChange={(e) => setForm((f) => ({ ...f, productUrl: e.target.value }))}
                placeholder="https://..."
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>App Store Link (iOS)</label>
              <input
                type="url"
                value={form.appStoreUrl}
                onChange={(e) => setForm((f) => ({ ...f, appStoreUrl: e.target.value }))}
                placeholder="https://apps.apple.com/..."
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Play Store Link (Android)</label>
              <input
                type="url"
                value={form.playStoreUrl}
                onChange={(e) => setForm((f) => ({ ...f, playStoreUrl: e.target.value }))}
                placeholder="https://play.google.com/..."
                style={inputStyle}
              />
            </div>
          </div>

          {/* UI Demo Video Upload + Optional Link / Cover Image */}
          <div
            style={{
              padding: 14,
              borderRadius: 10,
              backgroundColor: 'rgba(255, 23, 79, 0.04)',
              border: '1px solid rgba(255, 23, 79, 0.24)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#FF174F', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.72rem', fontWeight: 700 }}>
                <Video size={14} />
                <span>UI DEMO VIDEO UPLOAD / GOOGLE DRIVE</span>
              </div>
              <button
                type="button"
                onClick={() => setShowDriveSetup((v) => !v)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: storageStatus?.gdriveConfigured
                    ? '1px solid rgba(52,211,153,0.4)'
                    : '1px solid rgba(255,150,61,0.48)',
                  background: storageStatus?.gdriveConfigured
                    ? 'rgba(52,211,153,0.1)'
                    : 'rgba(255,150,61,0.12)',
                  color: storageStatus?.gdriveConfigured ? '#34D399' : '#FF963D',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '0.66rem',
                  cursor: 'pointer',
                }}
              >
                <Cloud size={12} />
                {storageStatus?.gdriveConfigured ? 'GOOGLE DRIVE CONNECTED' : 'CONNECT GOOGLE DRIVE'}
              </button>
            </div>

            {showDriveSetup && (
              <GoogleDriveConnectCard compact onStatusChange={(s) => setStorageStatus(s)} />
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Upload Video File to Google Drive</label>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <label
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '10px 12px',
                      borderRadius: 8,
                      backgroundColor: '#0A0A0E',
                      border: '1px dashed rgba(255,23,79,0.45)',
                      color: '#FFFFFF',
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                  >
                    <UploadCloud size={16} color="#FF174F" style={{ flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {videoFile ? videoFile.name : 'Choose UI video file...'}
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      style={{ display: 'none' }}
                      onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  {videoFile && (
                    <button
                      type="button"
                      onClick={() => setVideoFile(null)}
                      aria-label="Clear selected video file"
                      style={{ padding: '10px', borderRadius: 8, backgroundColor: '#14141B', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', cursor: 'pointer' }}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={labelStyle}>Or Paste Google Drive File Link</label>
                  {form.videoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setForm((f) => ({ ...f, videoUrl: '' }));
                        setVideoFile(null);
                      }}
                      style={{ background: 'none', border: 'none', color: '#FF7096', fontSize: '0.68rem', cursor: 'pointer', marginBottom: 6 }}
                    >
                      Clear URL
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={form.videoUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.trim()) setVideoFile(null);
                    setForm((f) => ({ ...f, videoUrl: val }));
                  }}
                  placeholder="https://drive.google.com/file/d/.../view"
                  style={inputStyle}
                />
                {form.videoUrl && isGoogleDriveUrl(form.videoUrl) && !extractGoogleDriveId(form.videoUrl) && (
                  <div style={{ color: '#FF963D', fontSize: '0.72rem', marginTop: 4 }}>
                    Folder URL detected — open the video in Google Drive and paste its file link (/file/d/...).
                  </div>
                )}
              </div>
            </div>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.78rem', color: 'rgba(255,255,255,0.78)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={requireDriveUpload}
                onChange={(e) => setRequireDriveUpload(e.target.checked)}
              />
              <span>Require Google Drive for file uploads (never save video files locally on Hostinger)</span>
            </label>

            <div>
              <label style={labelStyle}>Optional Cover Image (Thumbnail)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
                style={{ ...inputStyle, padding: 8 }}
              />
            </div>

            {loading && uploadProgress > 0 && (
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.72rem', color: '#FF174F' }}>
                Uploading UI video... {uploadProgress}%
                <div style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', marginTop: 4, overflow: 'hidden' }}>
                  <div style={{ width: `${uploadProgress}%`, height: '100%', backgroundColor: '#FF174F' }} />
                </div>
              </div>
            )}
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.86rem', color: '#FFFFFF' }}>
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
            />
            <span>Feature this product on Homepage</span>
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 6 }}>
            <button
              type="button"
              disabled={loading}
              onClick={() => setIsModalOpen(false)}
              style={{
                padding: '10px 18px',
                borderRadius: 8,
                backgroundColor: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.14)',
                color: '#FFFFFF',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '10px 22px',
                borderRadius: 8,
                background: 'linear-gradient(135deg, #FF174F, #B90E36)',
                border: 'none',
                color: '#FFFFFF',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {loading ? 'Saving...' : editingItem ? 'Save Changes' : 'Publish Product'}
            </button>
          </div>
        </form>
      </GlassModal>

      {/* Admin Video Preview Modal */}
      {previewVideo && (
        <GlassModal
          isOpen={Boolean(previewVideo)}
          onClose={() => setPreviewVideo(null)}
          title={`${previewVideo.name} — UI Video Preview`}
          maxWidth={880}
        >
          <div style={{ aspectRatio: '16 / 9', borderRadius: 10, overflow: 'hidden', backgroundColor: '#000' }}>
            <FuturisticVideoPlayer
              src={mediaUrl(previewVideo.videoUrl || '')}
              title={previewVideo.name}
              autoPlay
            />
          </div>
        </GlassModal>
      )}
    </div>
  );
}

export default ProductsManager;
