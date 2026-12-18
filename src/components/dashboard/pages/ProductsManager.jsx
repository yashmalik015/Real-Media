import { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  Globe,
  Smartphone,
  Cpu,
  Clapperboard,
  Layers,
  Play,
  Cloud,
} from 'lucide-react';
import { GlassModal } from '../ui/GlassModal.jsx';
import { ProductDemoVideoField } from '../ui/ProductDemoVideoField.jsx';
import { playClickSound, playHoverSound } from '../../../utils/audio.js';
import { api, mediaUrl, isGoogleDriveUrl, extractGoogleDriveId, getGoogleDriveThumbnailUrl, getProductDemoVideoUrl } from '../../../api.js';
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
  taxMode: 'exclusive',
  taxRatePercent: 18,
  requireRequirements: false,
  packages: [],
  published: true,
  productUrl: '',
  appStoreUrl: '',
  playStoreUrl: '',
  videoUrl: '',
  driveFileId: '',
  driveFileName: '',
  driveMimeType: '',
  driveFileSize: 0,
  driveResourceKey: '',
  driveWebViewLink: '',
  videoStorageProvider: 'none',
  videoStatus: 'none',
  videoError: '',
  videoLegacyUrl: '',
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
  const [videoUploading, setVideoUploading] = useState(false);

  const [form, setForm] = useState(INITIAL_FORM);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [storageStatus, setStorageStatus] = useState(null);

  useEffect(() => {
    api.getStorageStatus().then((s) => setStorageStatus(s)).catch(() => {});
  }, []);

  const openCreateModal = () => {
    playClickSound();
    setEditingItem(null);
    setForm(INITIAL_FORM);
    setThumbnailFile(null);
    setVideoUploading(false);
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
    const rawTax = p.taxConfig || {};
    const inferredTaxMode = rawTax.mode || (/exempt|0\s*%/i.test(p.gstNote || '') ? 'exempt' : /inclusive/i.test(p.gstNote || '') ? 'inclusive' : 'exclusive');
    const inferredTaxRate = rawTax.ratePercent ?? (inferredTaxMode === 'exempt' ? 0 : 18);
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
      taxMode: inferredTaxMode,
      taxRatePercent: inferredTaxRate,
      requireRequirements: Boolean(item.requireRequirements),
      packages: rawPackages.map((pk, idx) => {
        const featList = Array.isArray(pk.features) ? pk.features : [];
        return {
          id: pk.id || '',
          name: pk.name || '',
          price: pk.priceInr ? String(pk.priceInr) : (pk.price || ''),
          originalPrice: pk.originalPriceInr ? String(pk.originalPriceInr) : (pk.originalPrice ? String(pk.originalPrice) : ''),
          description: pk.description || '',
          displayOrder: pk.displayOrder ?? idx,
          active: pk.active !== false,
          features: featList,
          featuresText: featList.join('\n'),
        };
      }),
      published: item.published !== false && item.publishStatus !== 'draft' && item.publishStatus !== 'archived',
      productUrl: item.productUrl || '',
      appStoreUrl: item.appStoreUrl || '',
      playStoreUrl: item.playStoreUrl || '',
      videoUrl: item.videoUrl || '',
      driveFileId: item.driveFileId || '',
      driveFileName: item.driveFileName || '',
      driveMimeType: item.driveMimeType || '',
      driveFileSize: item.driveFileSize || 0,
      driveResourceKey: item.driveResourceKey || '',
      driveWebViewLink: item.driveWebViewLink || '',
      videoStorageProvider: item.videoStorageProvider || (item.driveFileId ? 'gdrive' : ''),
      videoStatus: item.videoStatus || 'none',
      videoError: item.videoError || '',
      videoLegacyUrl: item.videoLegacyUrl || '',
      thumbnailUrl: item.thumbnail || item.thumbnailUrl || '',
      featured: Boolean(item.featured),
    });
    setThumbnailFile(null);
    setVideoUploading(false);
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!form.name.trim()) {
      showToast('Product name is required.');
      return;
    }
    if (videoUploading) {
      showToast('Please wait for the Google Drive video upload to finish.');
      return;
    }
    const trimmedVideoUrl = String(form.videoUrl || '').trim();
    if (trimmedVideoUrl.startsWith('/uploads/')) {
      showToast('Local /uploads/ video paths are disabled. Upload the video to Google Drive or clear the legacy path.');
      return;
    }
    if (trimmedVideoUrl && isGoogleDriveUrl(trimmedVideoUrl) && !extractGoogleDriveId(trimmedVideoUrl)) {
      showToast('Please paste a Google Drive video file link (/file/d/...), not a folder link.');
      return;
    }
    setLoading(true);

    try {
      const resolvedVideoUrl = trimmedVideoUrl;
      const resolvedThumbUrl = form.thumbnailUrl.trim();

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
      const normalizedPackages = (Array.isArray(form.packages) ? form.packages : [])
        .map((pk, idx) => {
          const features = typeof pk.featuresText === 'string'
            ? pk.featuresText.split('\n').map((s) => s.trim()).filter(Boolean)
            : (Array.isArray(pk.features) ? pk.features : []);
          const priceNum = Number(String(pk.price || '').replace(/[^0-9.]/g, '')) || 0;
          const origNum = Number(String(pk.originalPrice || '').replace(/[^0-9.]/g, '')) || 0;
          const slugKey = String(pk.id || pk.name || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/(^_|_$)/g, '');
          const pkgId = slugKey ? (slugKey.startsWith('pkg_') ? slugKey : `pkg_${slugKey}`) : `pkg_tier_${idx + 1}`;
          return {
            id: pkgId,
            name: String(pk.name || '').trim(),
            priceInr: priceNum,
            price: priceNum > 0 ? `₹${priceNum.toLocaleString('en-IN')}` : String(pk.price || '').trim(),
            originalPriceInr: origNum > priceNum ? origNum : null,
            description: String(pk.description || '').trim(),
            displayOrder: Number.isFinite(Number(pk.displayOrder)) ? Number(pk.displayOrder) : idx,
            active: pk.active !== false,
            features,
          };
        })
        .filter((pk) => pk.name || pk.price || pk.description || pk.features.length > 0);
      const taxRateNum = form.taxMode === 'exempt' ? 0 : Math.max(0, Math.min(100, Number(form.taxRatePercent ?? 18) || 0));
      const defaultTaxNote =
        form.taxMode === 'exempt'
          ? 'GST Exempt'
          : form.taxMode === 'inclusive'
            ? `Inclusive of ${taxRateNum}% GST`
            : `Exclusive of ${taxRateNum}% GST`;
      const finalGstNote = form.gstNote.trim() || defaultTaxNote;
      const pricingPayload = {
        ...(editingItem?.pricing || {}),
        type: normalizedPricingType,
        currency: 'INR',
        currentPrice: numericPrice,
        originalPrice: numericOrig,
        plusSuffix: Boolean(form.plusSuffix),
        billingCycle: form.billingCycle || 'one_time',
        gstNote: finalGstNote,
        taxConfig: {
          mode: form.taxMode || 'exclusive',
          ratePercent: taxRateNum,
          note: finalGstNote,
        },
        packages: normalizedPackages,
      };
      fd.append('pricing', JSON.stringify(pricingPayload));
      fd.append('plans', JSON.stringify(normalizedPackages));
      fd.append('pricingType', normalizedPricingType);
      fd.append('price', numericPrice > 0 ? String(numericPrice) : '0');
      fd.append('requireRequirements', String(Boolean(form.requireRequirements)));
      fd.append('publishStatus', form.published !== false ? 'published' : 'draft');
      fd.append('published', String(form.published !== false));
      fd.append('productUrl', form.productUrl.trim());
      fd.append('appStoreUrl', form.appStoreUrl.trim());
      fd.append('playStoreUrl', form.playStoreUrl.trim());
      fd.append('videoUrl', resolvedVideoUrl);
      if (form.driveFileId) fd.append('driveFileId', form.driveFileId);
      if (form.driveResourceKey) fd.append('driveResourceKey', form.driveResourceKey);
      fd.append('thumbnailUrl', typeof resolvedThumbUrl === 'string' ? resolvedThumbUrl : form.thumbnailUrl.trim());
      fd.append('featured', String(Boolean(form.featured)));
      fd.append('requireDrive', 'true');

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
      setThumbnailFile(null);
      setVideoUploading(false);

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

      {/* Google Drive & Legacy Audit Status Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          padding: '10px 14px',
          borderRadius: 10,
          backgroundColor: storageStatus?.gdriveConfigured && storageStatus?.connectionState !== 'error'
            ? 'rgba(52,211,153,0.06)'
            : 'rgba(255,150,61,0.08)',
          border: storageStatus?.gdriveConfigured && storageStatus?.connectionState !== 'error'
            ? '1px solid rgba(52,211,153,0.28)'
            : '1px solid rgba(255,150,61,0.34)',
          fontSize: '0.78rem',
          color: '#D4D4DC',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Cloud size={15} color={storageStatus?.gdriveConfigured ? '#34D399' : '#FF963D'} />
          <span>
            {storageStatus?.gdriveConfigured
              ? `Google Drive Video Storage Active (${storageStatus.connectedEmail || 'Connected'} → ${storageStatus.productVideosFolderPath || 'Assets Weber / Products / Demo Videos'})`
              : 'Google Drive not connected yet — connect Google Drive inside any product editor before uploading demo videos.'}
          </span>
        </div>
        {products.some((p) => p.videoStatus === 'missing_legacy') && (
          <span
            style={{
              padding: '3px 9px',
              borderRadius: 4,
              backgroundColor: 'rgba(255,150,61,0.16)',
              border: '1px solid rgba(255,150,61,0.45)',
              color: '#FFB469',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.66rem',
            }}
          >
            {products.filter((p) => p.videoStatus === 'missing_legacy').length} LEGACY VIDEO(S) REQUIRE RE-UPLOAD TO DRIVE
          </span>
        )}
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
            const cardStreamSrc = getProductDemoVideoUrl(item);
            const thumb = item.thumbnail
              ? isGoogleDriveUrl(item.thumbnail)
                ? getGoogleDriveThumbnailUrl(item.thumbnail, 'w720')
                : mediaUrl(item.thumbnail)
              : isGoogleDriveUrl(item.driveWebViewLink || item.videoUrl)
              ? getGoogleDriveThumbnailUrl(item.driveWebViewLink || item.videoUrl, 'w720')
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
                  ) : cardStreamSrc ? (
                    <video
                      src={cardStreamSrc}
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
                    {item.driveFileId || item.videoStorageProvider === 'gdrive' ? (
                      <span
                        title={`Google Drive ID: ${item.driveFileId || item.mediaPublicId}`}
                        style={{
                          padding: '3px 8px',
                          borderRadius: 4,
                          backgroundColor: 'rgba(52,211,153,0.16)',
                          border: '1px solid rgba(52,211,153,0.45)',
                          color: '#34D399',
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: '0.62rem',
                        }}
                      >
                        GDRIVE
                      </span>
                    ) : item.videoStatus === 'missing_legacy' ? (
                      <span
                        title={item.videoError || 'Legacy video missing — re-upload to Google Drive'}
                        style={{
                          padding: '3px 8px',
                          borderRadius: 4,
                          backgroundColor: 'rgba(255,150,61,0.18)',
                          border: '1px solid rgba(255,150,61,0.5)',
                          color: '#FFB469',
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: '0.62rem',
                        }}
                      >
                        RE-UPLOAD VIDEO
                      </span>
                    ) : null}
                  </div>

                  {cardStreamSrc && (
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
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, alignItems: 'center' }}>
                <div>
                  <label style={labelStyle}>Tax / GST Mode</label>
                  <select
                    value={form.taxMode || 'exclusive'}
                    onChange={(e) => {
                      const nextMode = e.target.value;
                      const rate = nextMode === 'exempt' ? 0 : (form.taxRatePercent || 18);
                      setForm((f) => ({
                        ...f,
                        taxMode: nextMode,
                        taxRatePercent: rate,
                        gstNote: nextMode === 'exempt'
                          ? 'GST Exempt'
                          : nextMode === 'inclusive'
                            ? `Inclusive of ${rate}% GST`
                            : `Exclusive of ${rate}% GST`,
                      }));
                    }}
                    style={inputStyle}
                  >
                    <option value="exclusive">Exclusive of GST (+18%)</option>
                    <option value="inclusive">Inclusive of GST</option>
                    <option value="exempt">Tax Exempt (0%)</option>
                  </select>
                </div>
                {form.taxMode !== 'exempt' && (
                  <div>
                    <label style={labelStyle}>GST Rate (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={form.taxRatePercent ?? 18}
                      onChange={(e) => {
                        const rate = Number(e.target.value || 0);
                        setForm((f) => ({
                          ...f,
                          taxRatePercent: rate,
                          gstNote: f.taxMode === 'inclusive' ? `Inclusive of ${rate}% GST` : `Exclusive of ${rate}% GST`,
                        }));
                      }}
                      style={inputStyle}
                    />
                  </div>
                )}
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
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, paddingTop: 18, fontSize: '0.8rem', color: 'rgba(255,255,255,0.82)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.requireRequirements)}
                    onChange={(e) => setForm((f) => ({ ...f, requireRequirements: e.target.checked }))}
                  />
                  Require Project Brief on Checkout
                </label>
              </div>
            )}

            <div style={{ paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 10 }}>
                <div style={{ ...labelStyle, marginBottom: 0 }}>
                  Package Tiers ({Array.isArray(form.packages) ? form.packages.length : 0})
                </div>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({
                    ...f,
                    packages: [
                      ...(Array.isArray(f.packages) ? f.packages : []),
                      {
                        id: '',
                        name: '',
                        price: '',
                        originalPrice: '',
                        description: '',
                        displayOrder: Array.isArray(f.packages) ? f.packages.length : 0,
                        active: true,
                        features: [],
                        featuresText: '',
                      },
                    ],
                  }))}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 6,
                    backgroundColor: 'rgba(255,23,79,0.12)',
                    border: '1px solid rgba(255,23,79,0.35)',
                    color: '#FF7096',
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  + Add Tier
                </button>
              </div>
              {Array.isArray(form.packages) && form.packages.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 10 }}>
                  {form.packages.map((pk, idx) => (
                    <div key={idx} style={{ padding: 10, borderRadius: 8, backgroundColor: '#0A0A0E', border: pk.active === false ? '1px solid rgba(255,255,255,0.04)' : '1px solid rgba(255,255,255,0.08)', opacity: pk.active === false ? 0.65 : 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.64rem', color: 'rgba(255,255,255,0.45)' }}>
                          TIER 0{idx + 1} {pk.id ? `(${pk.id})` : ''}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem', color: '#D4D4DC', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={pk.active !== false}
                              onChange={(e) => setForm((f) => ({
                                ...f,
                                packages: f.packages.map((itemPk, i) => (i === idx ? { ...itemPk, active: e.target.checked } : itemPk)),
                              }))}
                            />
                            Active
                          </label>
                          <button
                            type="button"
                            onClick={() => setForm((f) => ({
                              ...f,
                              packages: f.packages.filter((_, i) => i !== idx),
                            }))}
                            title="Remove tier"
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#FF7096',
                              cursor: 'pointer',
                              fontSize: '0.74rem',
                              lineHeight: 1,
                              padding: '2px 4px',
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={pk.name}
                        onChange={(e) => setForm((f) => ({
                          ...f,
                          packages: f.packages.map((itemPk, i) => (i === idx ? { ...itemPk, name: e.target.value } : itemPk)),
                        }))}
                        placeholder="Tier Name (e.g. Basic)"
                        style={{ ...inputStyle, padding: '6px 9px', fontSize: '0.8rem' }}
                      />
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        <input
                          type="number"
                          min="0"
                          value={String(pk.price || '').replace(/[^0-9.]/g, '')}
                          onChange={(e) => setForm((f) => ({
                            ...f,
                            packages: f.packages.map((itemPk, i) => (i === idx ? { ...itemPk, price: e.target.value } : itemPk)),
                          }))}
                          placeholder="Price INR (5999)"
                          style={{ ...inputStyle, padding: '6px 9px', fontSize: '0.8rem' }}
                        />
                        <input
                          type="number"
                          min="0"
                          value={String(pk.originalPrice || '').replace(/[^0-9.]/g, '')}
                          onChange={(e) => setForm((f) => ({
                            ...f,
                            packages: f.packages.map((itemPk, i) => (i === idx ? { ...itemPk, originalPrice: e.target.value } : itemPk)),
                          }))}
                          placeholder="Orig Price (opt)"
                          style={{ ...inputStyle, padding: '6px 9px', fontSize: '0.78rem' }}
                        />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 6 }}>
                        <input
                          type="text"
                          value={pk.id || ''}
                          onChange={(e) => setForm((f) => ({
                            ...f,
                            packages: f.packages.map((itemPk, i) => (i === idx ? { ...itemPk, id: e.target.value } : itemPk)),
                          }))}
                          placeholder="Package ID (pkg_basic)"
                          style={{ ...inputStyle, padding: '5px 8px', fontSize: '0.74rem' }}
                        />
                        <input
                          type="number"
                          value={pk.displayOrder ?? idx}
                          onChange={(e) => setForm((f) => ({
                            ...f,
                            packages: f.packages.map((itemPk, i) => (i === idx ? { ...itemPk, displayOrder: Number(e.target.value) } : itemPk)),
                          }))}
                          placeholder="Order"
                          title="Display order"
                          style={{ ...inputStyle, padding: '5px 8px', fontSize: '0.74rem' }}
                        />
                      </div>
                      <input
                        type="text"
                        value={pk.description || ''}
                        onChange={(e) => setForm((f) => ({
                          ...f,
                          packages: f.packages.map((itemPk, i) => (i === idx ? { ...itemPk, description: e.target.value } : itemPk)),
                        }))}
                        placeholder="Short tier summary"
                        style={{ ...inputStyle, padding: '6px 9px', fontSize: '0.78rem' }}
                      />
                      <textarea
                        rows={3}
                        value={pk.featuresText !== undefined ? pk.featuresText : (Array.isArray(pk.features) ? pk.features.join('\n') : '')}
                        onChange={(e) => setForm((f) => ({
                          ...f,
                          packages: f.packages.map((itemPk, i) => (i === idx ? { ...itemPk, featuresText: e.target.value } : itemPk)),
                        }))}
                        placeholder="Features (one per line)"
                        style={{ ...inputStyle, padding: '6px 9px', fontSize: '0.76rem', resize: 'vertical' }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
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

          {/* UI Demo Video Upload — Enforced Google Drive Storage */}
          <ProductDemoVideoField
            productId={editingItem?.id || null}
            value={{
              videoUrl: form.videoUrl,
              driveFileId: form.driveFileId,
              driveFileName: form.driveFileName,
              driveMimeType: form.driveMimeType,
              driveFileSize: form.driveFileSize,
              driveResourceKey: form.driveResourceKey,
              driveWebViewLink: form.driveWebViewLink,
              videoStorageProvider: form.videoStorageProvider,
              videoStatus: form.videoStatus,
              videoError: form.videoError,
              videoLegacyUrl: form.videoLegacyUrl,
              thumbnailUrl: form.thumbnailUrl,
            }}
            onChange={(nextVideo) => setForm((f) => ({ ...f, ...nextVideo }))}
            onUploadingChange={setVideoUploading}
            onNotify={showToast}
          />

          <div>
            <label style={labelStyle}>Optional Cover Image (Thumbnail)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
              style={{ ...inputStyle, padding: 8 }}
            />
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
              disabled={loading || videoUploading}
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
              {loading ? 'Saving...' : videoUploading ? 'Uploading Video...' : editingItem ? 'Save Changes' : 'Publish Product'}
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
              src={getProductDemoVideoUrl(previewVideo)}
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
