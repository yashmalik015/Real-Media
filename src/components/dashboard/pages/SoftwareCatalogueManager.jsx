import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus, Search, Edit3, Trash2, Archive, RotateCcw, Eye, EyeOff, Save, X,
  Layers, FolderTree, Inbox, BarChart3, Upload, ChevronLeft, ChevronRight,
  Star, Home, Store, ExternalLink, AlertTriangle,
} from 'lucide-react';
import { api, mediaUrl } from '../../../api.js';
import { ProductDemoVideoField } from '../ui/ProductDemoVideoField.jsx';

const SUB_TABS = [
  { id: 'overview', label: 'Products Overview', icon: BarChart3 },
  { id: 'products', label: 'All Products', icon: Layers },
  { id: 'editor', label: 'Add / Edit Product', icon: Plus },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'enquiries', label: 'Product Enquiries', icon: Inbox },
];

const ENQUIRY_STATUSES = ['New', 'Contacted', 'Quotation Sent', 'Negotiation', 'Converted', 'Rejected'];

const EMPTY_PRODUCT_FORM = {
  id: null,
  name: '',
  slug: '',
  subtitle: '',
  shortDescription: '',
  description: '',
  problemSolved: '',
  category: '',
  categoryId: '',
  thumbnailUrl: '',
  gallery: [],
  featuresText: '',
  inclusionsText: '',
  technologiesText: '',
  timeline: '',
  maintenance: '',
  faqs: [{ question: '', answer: '' }],
  seoTitle: '',
  seoDescription: '',
  productUrl: '',
  docsUrl: '',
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
  pricingType: 'starting_from',
  currency: 'INR',
  currentPrice: '',
  originalPrice: '',
  plusSuffix: false,
  billingCycle: 'one_time',
  gstNote: 'Exclusive of 18% GST',
  taxMode: 'exclusive',
  taxRatePercent: 18,
  requireRequirements: false,
  packages: [],
  publishStatus: 'draft',
  featured: false,
  showOnHomepage: false,
  showInMarketplace: true,
  displayOrder: 0,
  availabilityStatus: 'Custom-Developed Solution (Built to Order)',
  enquiryButtonLabel: 'Get This Product',
};

const EMPTY_CAT_FORM = {
  id: null,
  name: '',
  slug: '',
  description: '',
  imageUrl: '',
  status: 'active',
  displayOrder: 0,
};

const fieldStyle = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: 6,
  background: '#0A0A0E',
  border: '1px solid rgba(255,255,255,0.12)',
  color: '#FFFFFF',
  fontSize: '0.86rem',
  boxSizing: 'border-box',
  outline: 'none',
};

const labelStyle = {
  display: 'block',
  marginBottom: 5,
  fontFamily: 'monospace',
  fontSize: '0.67rem',
  letterSpacing: '0.09em',
  textTransform: 'uppercase',
  color: '#92929B',
};

function slugifyText(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function SoftwareCatalogueManager({ showToast, onProductsChanged, onConvertToProject }) {
  const [subTab, setSubTab] = useState('overview');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  // All Products Filters & Pagination
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('order');
  const [page, setPage] = useState(1);
  const perPage = 8;

  // Product Editor State
  const [form, setForm] = useState(EMPTY_PRODUCT_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [thumbFile, setThumbFile] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [savingProduct, setSavingProduct] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);

  // Category Editor State
  const [catForm, setCatForm] = useState(EMPTY_CAT_FORM);
  const [catImageFile, setCatImageFile] = useState(null);
  const [savingCat, setSavingCat] = useState(false);

  // Enquiries Filter State
  const [enqProductFilter, setEnqProductFilter] = useState('all');
  const [enqStatusFilter, setEnqStatusFilter] = useState('all');
  const [notesDrafts, setNotesDrafts] = useState({});

  const notify = useCallback((msg) => {
    if (showToast) showToast(msg);
  }, [showToast]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, enqRes] = await Promise.all([
        api.getProductsByDivision('software', true),
        api.getProductCategories('software', true),
        api.getEnquiries({ division: 'software' }),
      ]);
      setProducts(prodRes?.products || []);
      setCategories(catRes?.categories || []);
      setEnquiries(enqRes?.enquiries || enqRes?.inquiries || []);
    } catch (err) {
      notify(err.message || 'Could not load Software Catalogue data.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadAll();
    }, 0);
    return () => clearTimeout(t);
  }, [loadAll]);

  // Overview Stats
  const stats = useMemo(() => {
    const published = products.filter((p) => p.publishStatus === 'published').length;
    const draft = products.filter((p) => p.publishStatus === 'draft').length;
    const archived = products.filter((p) => p.publishStatus === 'archived').length;
    const productEnquiriesCount = enquiries.filter((e) => e.productId || e.enquirySource === 'software_catalogue').length;
    return {
      total: products.length,
      published,
      draft,
      archived,
      categories: categories.length,
      enquiries: productEnquiriesCount,
      allSoftwareEnquiries: enquiries.length,
    };
  }, [products, categories, enquiries]);

  // Filtered + Sorted Products
  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (catFilter !== 'all' && (p.category || '') !== catFilter) return false;
      if (statusFilter !== 'all' && p.publishStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.slug || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    });
    const priceNum = (p) => Number(p.pricing?.currentPrice || 0);
    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return priceNum(a) - priceNum(b);
      if (sortBy === 'price-desc') return priceNum(b) - priceNum(a);
      if (sortBy === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      return (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0);
    });
  }, [products, search, catFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / perPage));
  const pagedProducts = filteredProducts.slice((page - 1) * perPage, page * perPage);

  // Open Create Product
  const startCreateProduct = () => {
    setForm({
      ...EMPTY_PRODUCT_FORM,
      category: categories[0]?.name || 'Websites & Web Applications',
      categoryId: categories[0]?.id || '',
      displayOrder: products.length + 1,
    });
    setSlugTouched(false);
    setThumbFile(null);
    setGalleryFiles([]);
    setSubTab('editor');
  };

  // Open Edit Product
  const startEditProduct = (p) => {
    const pricing = p.pricing || {};
    const pkgs = Array.isArray(pricing.packages) && pricing.packages.length > 0
      ? pricing.packages
      : Array.isArray(p.plans)
        ? p.plans
        : [];
    setForm({
      id: p.id,
      name: p.name || '',
      slug: p.slug || '',
      subtitle: p.subtitle || '',
      shortDescription: p.shortDescription || '',
      description: p.description || '',
      problemSolved: p.problemSolved || '',
      category: p.category || '',
      categoryId: p.categoryId || '',
      thumbnailUrl: p.thumbnail || p.thumbnailUrl || '',
      gallery: Array.isArray(p.gallery) ? p.gallery : [],
      featuresText: Array.isArray(p.features) ? p.features.join('\n') : '',
      inclusionsText: Array.isArray(p.inclusions) ? p.inclusions.join('\n') : '',
      technologiesText: Array.isArray(p.technologies) ? p.technologies.join(', ') : '',
      timeline: p.timeline || '',
      maintenance: p.maintenance || '',
      faqs: Array.isArray(p.faqs) && p.faqs.length > 0 ? p.faqs : [{ question: '', answer: '' }],
      seoTitle: p.seo?.title || '',
      seoDescription: p.seo?.description || '',
      productUrl: p.productUrl || '',
      docsUrl: p.docsUrl || '',
      videoUrl: p.videoUrl || '',
      driveFileId: p.driveFileId || '',
      driveFileName: p.driveFileName || '',
      driveMimeType: p.driveMimeType || '',
      driveFileSize: p.driveFileSize || 0,
      driveResourceKey: p.driveResourceKey || '',
      driveWebViewLink: p.driveWebViewLink || '',
      videoStorageProvider: p.videoStorageProvider || (p.driveFileId ? 'gdrive' : ''),
      videoStatus: p.videoStatus || 'none',
      videoError: p.videoError || '',
      videoLegacyUrl: p.videoLegacyUrl || '',
      pricingType: pricing.type || 'starting_from',
      currency: pricing.currency || 'INR',
      currentPrice: pricing.currentPrice ? String(pricing.currentPrice) : '',
      originalPrice: pricing.originalPrice ? String(pricing.originalPrice) : '',
      plusSuffix: Boolean(pricing.plusSuffix),
      billingCycle: pricing.billingCycle || 'one_time',
      gstNote: pricing.gstNote || 'Exclusive of 18% GST',
      taxMode: pricing.taxConfig?.mode || (/exempt|0\s*%/i.test(pricing.gstNote || '') ? 'exempt' : /inclusive/i.test(pricing.gstNote || '') ? 'inclusive' : 'exclusive'),
      taxRatePercent: pricing.taxConfig?.ratePercent ?? 18,
      requireRequirements: Boolean(p.requireRequirements),
      packages: pkgs.map((pk, idx) => ({
        id: pk.id || '',
        name: pk.name || '',
        price: pk.priceInr ? String(pk.priceInr) : (pk.price || ''),
        originalPrice: pk.originalPriceInr ? String(pk.originalPriceInr) : (pk.originalPrice ? String(pk.originalPrice) : ''),
        description: pk.description || '',
        displayOrder: pk.displayOrder ?? idx,
        active: pk.active !== false,
        featuresText: Array.isArray(pk.features) ? pk.features.join('\n') : '',
      })),
      publishStatus: p.publishStatus || 'draft',
      featured: Boolean(p.featured),
      showOnHomepage: Boolean(p.showOnHomepage),
      showInMarketplace: p.showInMarketplace !== false,
      displayOrder: Number(p.displayOrder) || 0,
      availabilityStatus: p.availabilityStatus || 'Custom-Developed Solution (Built to Order)',
      enquiryButtonLabel: p.enquiryButtonLabel || 'Get This Product',
    });
    setSlugTouched(true);
    setThumbFile(null);
    setGalleryFiles([]);
    setSubTab('editor');
  };

  const handleSaveProduct = async (e, overridePublishStatus = null) => {
    if (e) e.preventDefault();
    if (!form.name.trim()) {
      notify('Product name is required.');
      return;
    }
    const cleanSlug = slugifyText(form.slug || form.name);
    if (!cleanSlug) {
      notify('A valid product slug is required.');
      return;
    }
    if (videoUploading) {
      notify('Please wait for the Google Drive video upload to finish.');
      return;
    }
    if (String(form.videoUrl || '').trim().startsWith('/uploads/')) {
      notify('Local /uploads/ paths are disabled. Upload the video to Google Drive or clear it.');
      return;
    }
    setSavingProduct(true);
    try {
      const fd = new FormData();
      const matchedCat = categories.find((c) => c.name === form.category);
      const nextStatus = overridePublishStatus || form.publishStatus || 'draft';

      fd.append('division', 'software');
      fd.append('name', form.name.trim());
      fd.append('slug', cleanSlug);
      fd.append('subtitle', form.subtitle.trim());
      fd.append('shortDescription', form.shortDescription.trim());
      fd.append('description', form.description.trim());
      fd.append('problemSolved', form.problemSolved.trim());
      fd.append('category', form.category.trim());
      fd.append('categoryId', matchedCat?.id || form.categoryId || '');
      fd.append('thumbnailUrl', form.thumbnailUrl.trim());
      fd.append('gallery', JSON.stringify(form.gallery || []));
      fd.append('features', JSON.stringify(form.featuresText.split('\n').map((s) => s.trim()).filter(Boolean)));
      fd.append('inclusions', JSON.stringify(form.inclusionsText.split('\n').map((s) => s.trim()).filter(Boolean)));
      fd.append('technologies', JSON.stringify(form.technologiesText.split(',').map((s) => s.trim()).filter(Boolean)));
      fd.append('timeline', form.timeline.trim());
      fd.append('maintenance', form.maintenance.trim());
      fd.append('faqs', JSON.stringify((form.faqs || []).filter((f) => f.question.trim() && f.answer.trim())));
      fd.append('seo', JSON.stringify({
        title: form.seoTitle.trim() || `${form.name.trim()} — Assets Weber`,
        description: form.seoDescription.trim() || form.shortDescription.trim(),
      }));
      fd.append('productUrl', form.productUrl.trim());
      fd.append('docsUrl', form.docsUrl.trim());
      fd.append('videoUrl', form.videoUrl.trim());
      if (form.driveFileId) fd.append('driveFileId', form.driveFileId);
      if (form.driveResourceKey) fd.append('driveResourceKey', form.driveResourceKey);

      const pkgs = (form.packages || [])
        .filter((pk) => pk.name.trim())
        .map((pk, idx) => {
          const priceNum = Number(String(pk.price || '').replace(/[^0-9.]/g, '')) || 0;
          const origNum = Number(String(pk.originalPrice || '').replace(/[^0-9.]/g, '')) || 0;
          const slugKey = String(pk.id || pk.name || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/(^_|_$)/g, '');
          const pkgId = slugKey ? (slugKey.startsWith('pkg_') ? slugKey : `pkg_${slugKey}`) : `pkg_tier_${idx + 1}`;
          return {
            id: pkgId,
            name: pk.name.trim(),
            priceInr: priceNum,
            price: priceNum > 0 ? `₹${priceNum.toLocaleString('en-IN')}` : pk.price.trim(),
            originalPriceInr: origNum > priceNum ? origNum : null,
            description: pk.description.trim(),
            displayOrder: Number.isFinite(Number(pk.displayOrder)) ? Number(pk.displayOrder) : idx,
            active: pk.active !== false,
            features: (pk.featuresText || '').split('\n').map((s) => s.trim()).filter(Boolean),
          };
        });

      const taxRateNum = form.taxMode === 'exempt' ? 0 : Math.max(0, Math.min(100, Number(form.taxRatePercent ?? 18) || 0));
      const gstNoteClean = form.gstNote.trim() || (form.taxMode === 'exempt' ? 'GST Exempt' : form.taxMode === 'inclusive' ? `Inclusive of ${taxRateNum}% GST` : `Exclusive of ${taxRateNum}% GST`);

      fd.append('pricing', JSON.stringify({
        type: form.pricingType,
        currency: form.currency || 'INR',
        currentPrice: form.pricingType === 'custom_quote' ? 0 : Number(form.currentPrice || 0),
        originalPrice: form.originalPrice ? Number(form.originalPrice) : null,
        plusSuffix: Boolean(form.plusSuffix),
        billingCycle: form.billingCycle,
        gstNote: gstNoteClean,
        taxConfig: {
          mode: form.taxMode || 'exclusive',
          ratePercent: taxRateNum,
          note: gstNoteClean,
        },
        packages: pkgs,
      }));
      fd.append('plans', JSON.stringify(pkgs));
      fd.append('requireRequirements', String(Boolean(form.requireRequirements)));

      fd.append('publishStatus', nextStatus);
      fd.append('published', String(nextStatus === 'published'));
      fd.append('featured', String(Boolean(form.featured)));
      fd.append('showOnHomepage', String(Boolean(form.showOnHomepage)));
      fd.append('showInMarketplace', String(form.showInMarketplace !== false));
      fd.append('displayOrder', String(Number(form.displayOrder) || 0));
      fd.append('availabilityStatus', form.availabilityStatus.trim());
      fd.append('enquiryButtonLabel', form.enquiryButtonLabel.trim() || 'Get This Product');

      if (thumbFile) fd.append('thumbnail', thumbFile);
      galleryFiles.forEach((gf) => fd.append('gallery', gf));

      if (form.id) {
        await api.updateProduct(form.id, fd);
        notify(`Updated "${form.name.trim()}" (${nextStatus}).`);
      } else {
        await api.createProduct(fd);
        notify(`Created "${form.name.trim()}" (${nextStatus}).`);
      }

      await loadAll();
      if (onProductsChanged) await onProductsChanged();
      setSubTab('products');
    } catch (err) {
      notify(err.message || 'Could not save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleQuickStatus = async (p, nextStatus) => {
    try {
      await api.updateProductStatus(p.id, {
        publishStatus: nextStatus,
        published: nextStatus === 'published',
      });
      notify(`"${p.name}" is now ${nextStatus}.`);
      await loadAll();
      if (onProductsChanged) await onProductsChanged();
    } catch (err) {
      notify(err.message || 'Status update failed.');
    }
  };

  const handleToggleFlag = async (p, key) => {
    try {
      const currentVal = key === 'showInMarketplace' ? p.showInMarketplace !== false : Boolean(p[key]);
      await api.updateProductStatus(p.id, { [key]: !currentVal });
      await loadAll();
      if (onProductsChanged) await onProductsChanged();
    } catch (err) {
      notify(err.message || 'Update failed.');
    }
  };

  const handleDeleteProduct = async (p) => {
    if (!window.confirm(`Delete product "${p.name}"?`)) return;
    try {
      await api.deleteProduct(p.id, false);
      notify(`Deleted "${p.name}".`);
      await loadAll();
      if (onProductsChanged) await onProductsChanged();
    } catch (err) {
      if (err.data?.requiresForce) {
        const confirmForce = window.confirm(
          `${err.message}\n\nHistorical customer enquiries will be kept intact. Permanently delete this product anyway?`
        );
        if (!confirmForce) return;
        await api.deleteProduct(p.id, true);
        notify(`Deleted "${p.name}" (historical enquiries preserved).`);
        await loadAll();
        if (onProductsChanged) await onProductsChanged();
      } else {
        notify(err.message || 'Delete failed.');
      }
    }
  };

  // Category CRUD Handlers
  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) {
      notify('Category name is required.');
      return;
    }
    setSavingCat(true);
    try {
      const fd = new FormData();
      fd.append('name', catForm.name.trim());
      fd.append('slug', slugifyText(catForm.slug || catForm.name));
      fd.append('division', 'software');
      fd.append('description', catForm.description.trim());
      fd.append('status', catForm.status);
      fd.append('displayOrder', String(Number(catForm.displayOrder) || 0));
      if (catForm.imageUrl.trim()) fd.append('imageUrl', catForm.imageUrl.trim());
      if (catImageFile) fd.append('image', catImageFile);

      if (catForm.id) {
        await api.updateProductCategory(catForm.id, fd);
        notify(`Category "${catForm.name}" updated.`);
      } else {
        await api.createProductCategory(fd);
        notify(`Category "${catForm.name}" created.`);
      }
      setCatForm(EMPTY_CAT_FORM);
      setCatImageFile(null);
      await loadAll();
      if (onProductsChanged) await onProductsChanged();
    } catch (err) {
      notify(err.message || 'Could not save category.');
    } finally {
      setSavingCat(false);
    }
  };

  const handleToggleCategory = async (cat) => {
    try {
      const nextStatus = cat.status === 'active' ? 'inactive' : 'active';
      await api.updateProductCategory(cat.id, { status: nextStatus });
      notify(`Category "${cat.name}" is now ${nextStatus}.`);
      await loadAll();
      if (onProductsChanged) await onProductsChanged();
    } catch (err) {
      notify(err.message || 'Could not toggle category.');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?\n\nAssociated products will NOT be deleted.`)) return;
    try {
      await api.deleteProductCategory(cat.id);
      notify(`Deleted category "${cat.name}" cleanly.`);
      await loadAll();
      if (onProductsChanged) await onProductsChanged();
    } catch (err) {
      notify(err.message || 'Could not delete category.');
    }
  };

  // Filtered Product Enquiries
  const filteredEnquiries = useMemo(() => {
    return enquiries.filter((enq) => {
      if (enqProductFilter !== 'all' && (enq.productName || '') !== enqProductFilter && (enq.productId || '') !== enqProductFilter) {
        return false;
      }
      if (enqStatusFilter !== 'all' && (enq.status || 'New') !== enqStatusFilter) {
        return false;
      }
      return true;
    });
  }, [enquiries, enqProductFilter, enqStatusFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header & Sub-Navigation */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.16em' }}>
            CMS // SOFTWARE PRODUCTS &amp; PRICING CATALOGUE
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.95rem', fontFamily: "'Bebas Neue', sans-serif", color: '#FFFFFF', letterSpacing: '0.05em' }}>
            SOFTWARE CATALOGUE
          </h2>
        </div>

        <button
          type="button"
          onClick={startCreateProduct}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            padding: '10px 18px',
            borderRadius: 8,
            border: 'none',
            background: '#FF174F',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.84rem',
            cursor: 'pointer',
          }}
        >
          <Plus size={16} /> Add Software Product
        </button>
      </div>

      {/* Section Sub-tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingBottom: 14, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        {SUB_TABS.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '9px 14px',
                borderRadius: 6,
                border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                background: active ? 'rgba(255,23,79,0.16)' : '#0B0B10',
                color: active ? '#fff' : '#92929B',
                fontSize: '0.8rem',
                fontWeight: active ? 600 : 500,
                cursor: 'pointer',
              }}
            >
              <Icon size={14} color={active ? '#FF174F' : '#92929B'} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ── 01. PRODUCTS OVERVIEW ── */}
      {subTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 14 }}>
            {[
              { label: 'Total Products', val: stats.total, color: '#fff' },
              { label: 'Published', val: stats.published, color: '#34D399' },
              { label: 'Drafts', val: stats.draft, color: '#FBBF24' },
              { label: 'Archived', val: stats.archived, color: '#92929B' },
              { label: 'Categories', val: stats.categories, color: '#fff' },
              { label: 'Software Enquiries', val: stats.allSoftwareEnquiries, color: '#FF174F' },
            ].map((s) => (
              <div key={s.label} style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ fontFamily: 'monospace', fontSize: '0.66rem', color: '#92929B', letterSpacing: '0.1em' }}>
                  {s.label.toUpperCase()}
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: s.color, marginTop: 8 }}>{s.val}</div>
              </div>
            ))}
          </div>

          <div style={{ padding: 22, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, color: '#fff', fontSize: '1.1rem' }}>Catalogue Distribution by Category</h3>
              <button type="button" onClick={() => setSubTab('products')} style={{ background: 'none', border: 'none', color: '#FF174F', cursor: 'pointer', fontSize: '0.82rem' }}>
                Manage All Products →
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
              {categories.map((cat) => {
                const count = products.filter((p) => p.category === cat.name).length;
                return (
                  <div key={cat.id} style={{ padding: 14, borderRadius: 8, background: '#07070A', border: '1px solid rgba(255,255,255,0.07)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ color: '#fff', fontWeight: 600, fontSize: '0.88rem' }}>{cat.name}</div>
                      <div style={{ color: cat.status === 'active' ? '#34D399' : '#92929B', fontSize: '0.72rem', fontFamily: 'monospace' }}>
                        {cat.status.toUpperCase()}
                      </div>
                    </div>
                    <strong style={{ fontSize: '1.2rem', color: '#FF174F' }}>{count}</strong>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── 02. ALL PRODUCTS ── */}
      {subTab === 'products' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, padding: 14, borderRadius: 8, background: '#0B0B10', border: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={14} color="#92929B" style={{ position: 'absolute', left: 10, top: 11 }} />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search by product name or slug..."
                style={{ ...fieldStyle, paddingLeft: 32 }}
              />
            </div>
            <select value={catFilter} onChange={(e) => { setCatFilter(e.target.value); setPage(1); }} style={{ ...fieldStyle, width: 'auto', minWidth: 180 }}>
              <option value="all">All Categories</option>
              {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} style={{ ...fieldStyle, width: 'auto', minWidth: 140 }}>
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ ...fieldStyle, width: 'auto', minWidth: 150 }}>
              <option value="order">Display Order</option>
              <option value="price-asc">Price Low → High</option>
              <option value="price-desc">Price High → Low</option>
              <option value="newest">Newest First</option>
            </select>
          </div>

          {loading ? (
            <div style={{ padding: 36, textAlign: 'center', color: '#92929B' }}>Loading products...</div>
          ) : pagedProducts.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {pagedProducts.map((p) => (
                <div key={p.id} style={{ padding: 16, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 260 }}>
                    <div style={{ width: 64, height: 48, borderRadius: 6, background: '#07070A', border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden', flexShrink: 0, display: 'grid', placeItems: 'center' }}>
                      {(p.thumbnail || p.thumbnailUrl) ? (
                        <img src={mediaUrl(p.thumbnail || p.thumbnailUrl)} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <Layers size={18} color="#FF174F" />
                      )}
                    </div>
                    <div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center', marginBottom: 4 }}>
                        <strong style={{ color: '#fff', fontSize: '1.02rem' }}>{p.name}</strong>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: 4,
                          fontSize: '0.66rem',
                          fontFamily: 'monospace',
                          background: p.publishStatus === 'published' ? 'rgba(52,211,153,0.14)' : p.publishStatus === 'draft' ? 'rgba(251,191,36,0.14)' : 'rgba(255,255,255,0.06)',
                          color: p.publishStatus === 'published' ? '#34D399' : p.publishStatus === 'draft' ? '#FBBF24' : '#92929B',
                        }}>
                          {(p.publishStatus || 'published').toUpperCase()}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: '#92929B' }}>{p.category}</span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#92929B' }}>
                        Slug: <code style={{ color: '#D4D4DC' }}>/{p.slug}</code> •{' '}
                        {p.pricing?.type === 'custom_quote' || !p.pricing?.currentPrice
                          ? 'Custom Quote'
                          : `₹${Number(p.pricing.currentPrice).toLocaleString('en-IN')}${p.pricing.plusSuffix ? '+' : ''}`}{' '}
                        • Order #{p.displayOrder ?? 0}
                        {p.enquiryCount > 0 ? (
                          <span style={{ color: '#FF7096' }}> • {p.enquiryCount} enquiry{p.enquiryCount > 1 ? 's' : ''}</span>
                        ) : null}
                        {p.showInMarketplace === false ? (
                          <span style={{ color: '#FBBF24' }}> • Hidden from Marketplace</span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                    <button type="button" onClick={() => handleToggleFlag(p, 'featured')} title="Toggle Featured" style={{ padding: '6px 9px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: p.featured ? 'rgba(255,23,79,0.2)' : '#111116', color: p.featured ? '#FF174F' : '#92929B', cursor: 'pointer' }}>
                      <Star size={14} />
                    </button>
                    <button type="button" onClick={() => handleToggleFlag(p, 'showOnHomepage')} title="Toggle Show on Homepage" style={{ padding: '6px 9px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: p.showOnHomepage ? 'rgba(52,211,153,0.18)' : '#111116', color: p.showOnHomepage ? '#34D399' : '#92929B', cursor: 'pointer' }}>
                      <Home size={14} />
                    </button>
                    <button type="button" onClick={() => handleToggleFlag(p, 'showInMarketplace')} title="Toggle Display in Marketplace" style={{ padding: '6px 9px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: p.showInMarketplace !== false ? 'rgba(56,189,248,0.16)' : '#111116', color: p.showInMarketplace !== false ? '#38BDF8' : '#92929B', cursor: 'pointer' }}>
                      <Store size={14} />
                    </button>
                    {p.publishStatus === 'published' ? (
                      <button type="button" onClick={() => handleQuickStatus(p, 'draft')} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#111116', color: '#FBBF24', fontSize: '0.75rem', cursor: 'pointer' }}>
                        <EyeOff size={13} /> Unpublish
                      </button>
                    ) : (
                      <button type="button" onClick={() => handleQuickStatus(p, 'published')} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(52,211,153,0.35)', background: 'rgba(52,211,153,0.1)', color: '#34D399', fontSize: '0.75rem', cursor: 'pointer' }}>
                        <Eye size={13} /> Publish
                      </button>
                    )}
                    {p.publishStatus === 'archived' ? (
                      <button type="button" onClick={() => handleQuickStatus(p, 'draft')} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#111116', color: '#D4D4DC', fontSize: '0.75rem', cursor: 'pointer' }}>
                        <RotateCcw size={13} /> Restore
                      </button>
                    ) : (
                      <button type="button" onClick={() => handleQuickStatus(p, 'archived')} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#111116', color: '#92929B', fontSize: '0.75rem', cursor: 'pointer' }}>
                        <Archive size={13} /> Archive
                      </button>
                    )}
                    <button type="button" onClick={() => startEditProduct(p)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 11px', borderRadius: 6, border: '1px solid rgba(255,23,79,0.4)', background: 'rgba(255,23,79,0.12)', color: '#fff', fontSize: '0.75rem', cursor: 'pointer' }}>
                      <Edit3 size={13} /> Edit
                    </button>
                    <button type="button" onClick={() => handleDeleteProduct(p)} style={{ padding: '6px 9px', borderRadius: 6, border: 'none', background: 'rgba(255,23,79,0.12)', color: '#FF7096', cursor: 'pointer' }} aria-label="Delete product">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: 40, textAlign: 'center', color: '#92929B', borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
              No products match your search/filter.
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6 }}>
              <span style={{ fontSize: '0.8rem', color: '#92929B' }}>
                Showing {(page - 1) * perPage + 1}–{Math.min(page * perPage, filteredProducts.length)} of {filteredProducts.length}
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={{ padding: '7px 12px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#0B0B10', color: '#fff', cursor: page <= 1 ? 'not-allowed' : 'pointer' }}>
                  <ChevronLeft size={14} />
                </button>
                <span style={{ padding: '7px 10px', color: '#fff', fontSize: '0.82rem' }}>{page} / {totalPages}</span>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} style={{ padding: '7px 12px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#0B0B10', color: '#fff', cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── 03. ADD / EDIT PRODUCT FORM ── */}
      {subTab === 'editor' && (
        <form onSubmit={(e) => handleSaveProduct(e, null)} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ padding: 22, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ margin: 0, color: '#fff', fontSize: '1.15rem' }}>
              {form.id ? `Editing: ${form.name}` : 'Create New Software Product'}
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Product Name *</label>
                <input
                  style={fieldStyle}
                  required
                  value={form.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((f) => ({ ...f, name: val, slug: slugTouched ? f.slug : slugifyText(val) }));
                  }}
                  placeholder="e.g. AW Landing"
                />
              </div>
              <div>
                <label style={labelStyle}>Unique Product Slug *</label>
                <input
                  style={fieldStyle}
                  required
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm((f) => ({ ...f, slug: slugifyText(e.target.value) }));
                  }}
                  placeholder="aw-landing"
                />
              </div>
              <div>
                <label style={labelStyle}>Category *</label>
                <select style={fieldStyle} value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                  {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Product Subtitle / Tagline</label>
              <input style={fieldStyle} value={form.subtitle} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} placeholder="Concise engineering subtitle" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Short Description</label>
                <textarea rows={3} style={fieldStyle} value={form.shortDescription} onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))} />
              </div>
              <div>
                <label style={labelStyle}>Problem It Solves</label>
                <textarea rows={3} style={fieldStyle} value={form.problemSolved} onChange={(e) => setForm((f) => ({ ...f, problemSolved: e.target.value }))} />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Complete Description</label>
              <textarea rows={4} style={fieldStyle} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Features List (One Per Line)</label>
                <textarea rows={4} style={fieldStyle} value={form.featuresText} onChange={(e) => setForm((f) => ({ ...f, featuresText: e.target.value }))} />
              </div>
              <div>
                <label style={labelStyle}>What&apos;s Included (One Per Line)</label>
                <textarea rows={4} style={fieldStyle} value={form.inclusionsText} onChange={(e) => setForm((f) => ({ ...f, inclusionsText: e.target.value }))} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Technologies Used (Comma-Separated)</label>
                <input style={fieldStyle} value={form.technologiesText} onChange={(e) => setForm((f) => ({ ...f, technologiesText: e.target.value }))} placeholder="React, Node.js, MongoDB" />
              </div>
              <div>
                <label style={labelStyle}>Delivery Timeline</label>
                <input style={fieldStyle} value={form.timeline} onChange={(e) => setForm((f) => ({ ...f, timeline: e.target.value }))} placeholder="e.g. 2–4 Weeks" />
              </div>
              <div>
                <label style={labelStyle}>Maintenance Details</label>
                <input style={fieldStyle} value={form.maintenance} onChange={(e) => setForm((f) => ({ ...f, maintenance: e.target.value }))} placeholder="30 days warranty + optional AMC" />
              </div>
            </div>
          </div>

          {/* Media & Gallery */}
          <div style={{ padding: 22, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h4 style={{ margin: 0, color: '#fff' }}>Images, Gallery &amp; Demo Links</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Upload Product Thumbnail</label>
                <input type="file" accept="image/*" onChange={(e) => setThumbFile(e.target.files?.[0] || null)} style={{ color: '#92929B', fontSize: '0.8rem', marginBottom: 6 }} />
                <input style={fieldStyle} value={form.thumbnailUrl} onChange={(e) => setForm((f) => ({ ...f, thumbnailUrl: e.target.value }))} placeholder="Or existing thumbnail URL" />
              </div>
              <div>
                <label style={labelStyle}>Upload Multiple Gallery Images</label>
                <input type="file" accept="image/*" multiple onChange={(e) => setGalleryFiles(Array.from(e.target.files || []).slice(0, 8))} style={{ color: '#92929B', fontSize: '0.8rem', marginBottom: 6 }} />
                {form.gallery?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                    {form.gallery.map((gUrl, gIdx) => (
                      <div key={gUrl + gIdx} style={{ position: 'relative', width: 58, height: 42, borderRadius: 4, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.14)' }}>
                        <img src={mediaUrl(gUrl)} alt="gallery" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <button type="button" onClick={() => setForm((f) => ({ ...f, gallery: f.gallery.filter((_, i) => i !== gIdx) }))} style={{ position: 'absolute', top: 0, right: 0, background: 'rgba(0,0,0,0.75)', border: 'none', color: '#fff', width: 16, height: 16, cursor: 'pointer', fontSize: '0.6rem' }}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label style={labelStyle}>Live Product URL</label>
                <input style={fieldStyle} value={form.productUrl} onChange={(e) => setForm((f) => ({ ...f, productUrl: e.target.value }))} placeholder="Live reference URL" />
              </div>
            </div>

            <ProductDemoVideoField
              productId={form.id || null}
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
              onNotify={notify}
            />
          </div>

          {/* Pricing Configuration */}
          <div style={{ padding: 22, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h4 style={{ margin: 0, color: '#fff' }}>Pricing Configuration &amp; Packages</h4>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, packages: [...(f.packages || []), { id: '', name: '', price: '', originalPrice: '', description: '', displayOrder: (f.packages || []).length, active: true, featuresText: '' }] }))}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 6, border: '1px solid rgba(255,23,79,0.4)', background: 'rgba(255,23,79,0.1)', color: '#FF174F', fontSize: '0.78rem', cursor: 'pointer' }}
              >
                <Plus size={13} /> Add Package Tier (Basic/Pro/Enterprise)
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Pricing Type</label>
                <select style={fieldStyle} value={form.pricingType} onChange={(e) => setForm((f) => ({ ...f, pricingType: e.target.value }))}>
                  <option value="starting_from">Starting From</option>
                  <option value="fixed">Fixed Price</option>
                  <option value="custom_quote">Custom Quote</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Current Price (INR)</label>
                <input type="number" style={fieldStyle} value={form.currentPrice} onChange={(e) => setForm((f) => ({ ...f, currentPrice: e.target.value }))} placeholder="14999" />
              </div>
              <div>
                <label style={labelStyle}>Original Price (Optional Strikethrough)</label>
                <input type="number" style={fieldStyle} value={form.originalPrice} onChange={(e) => setForm((f) => ({ ...f, originalPrice: e.target.value }))} placeholder="Optional" />
              </div>
              <div>
                <label style={labelStyle}>Billing Option</label>
                <select style={fieldStyle} value={form.billingCycle} onChange={(e) => setForm((f) => ({ ...f, billingCycle: e.target.value }))}>
                  <option value="one_time">One-Time</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Tax / GST Mode</label>
                <select
                  style={fieldStyle}
                  value={form.taxMode || 'exclusive'}
                  onChange={(e) => {
                    const nextMode = e.target.value;
                    const rate = nextMode === 'exempt' ? 0 : (form.taxRatePercent || 18);
                    setForm((f) => ({
                      ...f,
                      taxMode: nextMode,
                      taxRatePercent: rate,
                      gstNote: nextMode === 'exempt' ? 'GST Exempt' : nextMode === 'inclusive' ? `Inclusive of ${rate}% GST` : `Exclusive of ${rate}% GST`,
                    }));
                  }}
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
                    style={fieldStyle}
                    value={form.taxRatePercent ?? 18}
                    onChange={(e) => {
                      const rate = Number(e.target.value || 0);
                      setForm((f) => ({
                        ...f,
                        taxRatePercent: rate,
                        gstNote: f.taxMode === 'inclusive' ? `Inclusive of ${rate}% GST` : `Exclusive of ${rate}% GST`,
                      }));
                    }}
                  />
                </div>
              )}
              <div>
                <label style={labelStyle}>GST Information</label>
                <input style={fieldStyle} value={form.gstNote} onChange={(e) => setForm((f) => ({ ...f, gstNote: e.target.value }))} />
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: '#D4D4DC', cursor: 'pointer' }}>
                <input type="checkbox" checked={form.plusSuffix} onChange={(e) => setForm((f) => ({ ...f, plusSuffix: e.target.checked }))} />
                Show &ldquo;+&rdquo; suffix next to price (e.g. ₹99,999+)
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: '#D4D4DC', cursor: 'pointer' }}>
                <input type="checkbox" checked={Boolean(form.requireRequirements)} onChange={(e) => setForm((f) => ({ ...f, requireRequirements: e.target.checked }))} />
                Require Project Requirements on Checkout
              </label>
            </div>

            {(form.packages || []).map((pk, idx) => (
              <div key={idx} style={{ padding: 14, borderRadius: 8, background: '#07070A', border: '1px solid rgba(255,255,255,0.08)', opacity: pk.active === false ? 0.65 : 1, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, alignItems: 'start' }}>
                <input style={fieldStyle} value={pk.name} onChange={(e) => setForm((f) => ({ ...f, packages: f.packages.map((r, i) => i === idx ? { ...r, name: e.target.value } : r) }))} placeholder="Tier (Basic/Pro/Enterprise)" />
                <input type="number" min="0" style={fieldStyle} value={String(pk.price || '').replace(/[^0-9.]/g, '')} onChange={(e) => setForm((f) => ({ ...f, packages: f.packages.map((r, i) => i === idx ? { ...r, price: e.target.value } : r) }))} placeholder="Price INR (5999)" />
                <input type="number" min="0" style={fieldStyle} value={String(pk.originalPrice || '').replace(/[^0-9.]/g, '')} onChange={(e) => setForm((f) => ({ ...f, packages: f.packages.map((r, i) => i === idx ? { ...r, originalPrice: e.target.value } : r) }))} placeholder="Orig Price (optional)" />
                <input style={fieldStyle} value={pk.id || ''} onChange={(e) => setForm((f) => ({ ...f, packages: f.packages.map((r, i) => i === idx ? { ...r, id: e.target.value } : r) }))} placeholder="ID (pkg_basic)" />
                <input style={fieldStyle} value={pk.description} onChange={(e) => setForm((f) => ({ ...f, packages: f.packages.map((r, i) => i === idx ? { ...r, description: e.target.value } : r) }))} placeholder="Short tier summary" />
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 6 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.78rem', color: '#D4D4DC', cursor: 'pointer' }}>
                    <input type="checkbox" checked={pk.active !== false} onChange={(e) => setForm((f) => ({ ...f, packages: f.packages.map((r, i) => i === idx ? { ...r, active: e.target.checked } : r) }))} />
                    Active
                  </label>
                  <button type="button" onClick={() => setForm((f) => ({ ...f, packages: f.packages.filter((_, i) => i !== idx) }))} style={{ background: 'none', border: 'none', color: '#FF7096', cursor: 'pointer' }}>
                    <X size={15} />
                  </button>
                </div>
                <textarea rows={2} style={{ ...fieldStyle, gridColumn: '1 / -1' }} value={pk.featuresText} onChange={(e) => setForm((f) => ({ ...f, packages: f.packages.map((r, i) => i === idx ? { ...r, featuresText: e.target.value } : r) }))} placeholder="Package features (one per line)" />
              </div>
            ))}
          </div>

          {/* FAQs, SEO & Publishing Configuration */}
          <div style={{ padding: 22, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ margin: 0, color: '#fff' }}>FAQs, SEO Metadata &amp; Publishing Configuration</h4>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, faqs: [...(f.faqs || []), { question: '', answer: '' }] }))}
                style={{ background: 'none', border: 'none', color: '#FF174F', fontSize: '0.78rem', cursor: 'pointer' }}
              >
                + Add FAQ Row
              </button>
            </div>

            {(form.faqs || []).map((fq, idx) => (
              <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 10 }}>
                <input style={fieldStyle} value={fq.question} onChange={(e) => setForm((f) => ({ ...f, faqs: f.faqs.map((r, i) => i === idx ? { ...r, question: e.target.value } : r) }))} placeholder="Question" />
                <input style={fieldStyle} value={fq.answer} onChange={(e) => setForm((f) => ({ ...f, faqs: f.faqs.map((r, i) => i === idx ? { ...r, answer: e.target.value } : r) }))} placeholder="Answer" />
                <button type="button" onClick={() => setForm((f) => ({ ...f, faqs: f.faqs.filter((_, i) => i !== idx) }))} style={{ background: 'none', border: 'none', color: '#92929B', cursor: 'pointer' }}><X size={14} /></button>
              </div>
            ))}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>SEO Title</label>
                <input style={fieldStyle} value={form.seoTitle} onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))} />
              </div>
              <div>
                <label style={labelStyle}>SEO Meta Description</label>
                <input style={fieldStyle} value={form.seoDescription} onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Publishing Status</label>
                <select style={fieldStyle} value={form.publishStatus} onChange={(e) => setForm((f) => ({ ...f, publishStatus: e.target.value }))}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Display Order</label>
                <input type="number" style={fieldStyle} value={form.displayOrder} onChange={(e) => setForm((f) => ({ ...f, displayOrder: Number(e.target.value) || 0 }))} />
              </div>
              <div>
                <label style={labelStyle}>Availability Label</label>
                <input style={fieldStyle} value={form.availabilityStatus} onChange={(e) => setForm((f) => ({ ...f, availabilityStatus: e.target.value }))} />
              </div>
              <div>
                <label style={labelStyle}>Enquiry Button Label</label>
                <input style={fieldStyle} value={form.enquiryButtonLabel} onChange={(e) => setForm((f) => ({ ...f, enquiryButtonLabel: e.target.value }))} />
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.84rem', color: '#D4D4DC', cursor: 'pointer' }}>
                <input type="checkbox" checked={form.featured} onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))} />
                Featured Product
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.84rem', color: '#D4D4DC', cursor: 'pointer' }}>
                <input type="checkbox" checked={form.showOnHomepage} onChange={(e) => setForm((f) => ({ ...f, showOnHomepage: e.target.checked }))} />
                Display on Homepage
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.84rem', color: '#D4D4DC', cursor: 'pointer' }}>
                <input type="checkbox" checked={form.showInMarketplace !== false} onChange={(e) => setForm((f) => ({ ...f, showInMarketplace: e.target.checked }))} />
                Display in Software Marketplace
              </label>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <button type="button" onClick={() => setSubTab('products')} style={{ padding: '10px 16px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.14)', background: 'transparent', color: '#fff', cursor: 'pointer' }}>
                Cancel
              </button>
              <button type="button" disabled={savingProduct} onClick={() => handleSaveProduct(null, 'draft')} style={{ padding: '10px 16px', borderRadius: 6, border: '1px solid rgba(251,191,36,0.45)', background: 'rgba(251,191,36,0.1)', color: '#FBBF24', fontWeight: 600, cursor: 'pointer' }}>
                Save as Draft
              </button>
              <button type="submit" disabled={savingProduct} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 18px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                <Save size={14} /> {savingProduct ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ── 04. CATEGORIES MANAGEMENT ── */}
      {subTab === 'categories' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 20, alignItems: 'start' }}>
          <form onSubmit={handleSaveCategory} style={{ padding: 20, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ margin: 0, color: '#fff', fontSize: '1.1rem' }}>
              {catForm.id ? `Edit Category: ${catForm.name}` : 'Create Category'}
            </h3>
            <div>
              <label style={labelStyle}>Category Name *</label>
              <input style={fieldStyle} required value={catForm.name} onChange={(e) => setCatForm((c) => ({ ...c, name: e.target.value, slug: c.id ? c.slug : slugifyText(e.target.value) }))} />
            </div>
            <div>
              <label style={labelStyle}>Slug</label>
              <input style={fieldStyle} value={catForm.slug} onChange={(e) => setCatForm((c) => ({ ...c, slug: slugifyText(e.target.value) }))} />
            </div>
            <div>
              <label style={labelStyle}>Description</label>
              <textarea rows={3} style={fieldStyle} value={catForm.description} onChange={(e) => setCatForm((c) => ({ ...c, description: e.target.value }))} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={labelStyle}>Display Order</label>
                <input type="number" style={fieldStyle} value={catForm.displayOrder} onChange={(e) => setCatForm((c) => ({ ...c, displayOrder: Number(e.target.value) || 0 }))} />
              </div>
              <div>
                <label style={labelStyle}>Status</label>
                <select style={fieldStyle} value={catForm.status} onChange={(e) => setCatForm((c) => ({ ...c, status: e.target.value }))}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div>
              <label style={labelStyle}>Category Image (Upload or URL)</label>
              <label style={{ ...fieldStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', marginBottom: 6 }}>
                <span style={{ color: '#92929B' }}>{catImageFile ? catImageFile.name : 'Choose image file'}</span>
                <Upload size={14} color="#FF174F" />
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => setCatImageFile(e.target.files?.[0] || null)} />
              </label>
              <input style={fieldStyle} value={catForm.imageUrl} onChange={(e) => setCatForm((c) => ({ ...c, imageUrl: e.target.value }))} placeholder="Or image URL" />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {catForm.id && (
                <button type="button" onClick={() => setCatForm(EMPTY_CAT_FORM)} style={{ padding: '9px 14px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.14)', background: 'transparent', color: '#fff', cursor: 'pointer' }}>Cancel</button>
              )}
              <button type="submit" disabled={savingCat} style={{ flex: 1, padding: '10px 16px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                {savingCat ? 'Saving...' : catForm.id ? 'Update Category' : 'Add Category'}
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {categories.map((cat) => {
              const prodCount = products.filter((p) => p.category === cat.name).length;
              return (
                <div key={cat.id} style={{ padding: 16, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <strong style={{ color: '#fff' }}>{cat.name}</strong>
                      <span style={{ fontSize: '0.68rem', fontFamily: 'monospace', color: cat.status === 'active' ? '#34D399' : '#92929B' }}>
                        {cat.status.toUpperCase()}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: '#92929B' }}>• Order #{cat.displayOrder} • {prodCount} products</span>
                    </div>
                    {cat.description && <div style={{ fontSize: '0.8rem', color: '#92929B' }}>{cat.description.slice(0, 120)}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" onClick={() => handleToggleCategory(cat)} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#111116', color: '#D4D4DC', fontSize: '0.74rem', cursor: 'pointer' }}>
                      {cat.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <button type="button" onClick={() => setCatForm({ id: cat.id, name: cat.name, slug: cat.slug, description: cat.description || '', imageUrl: cat.image || '', status: cat.status, displayOrder: cat.displayOrder || 0 })} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(255,23,79,0.35)', background: 'rgba(255,23,79,0.1)', color: '#fff', fontSize: '0.74rem', cursor: 'pointer' }}>
                      Edit
                    </button>
                    <button type="button" onClick={() => handleDeleteCategory(cat)} style={{ padding: '6px 9px', borderRadius: 6, border: 'none', background: 'rgba(255,23,79,0.12)', color: '#FF7096', cursor: 'pointer' }} aria-label="Delete category">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
            <div style={{ padding: 12, borderRadius: 8, background: 'rgba(255,255,255,0.03)', color: '#92929B', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={14} color="#FBBF24" />
              Deleting a category safely keeps all its associated products intact.
            </div>
          </div>
        </div>
      )}

      {/* ── 05. PRODUCT ENQUIRIES ── */}
      {subTab === 'enquiries' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <select value={enqProductFilter} onChange={(e) => setEnqProductFilter(e.target.value)} style={{ ...fieldStyle, width: 'auto', minWidth: 210 }}>
              <option value="all">All Software Products</option>
              {products.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
            </select>
            <select value={enqStatusFilter} onChange={(e) => setEnqStatusFilter(e.target.value)} style={{ ...fieldStyle, width: 'auto', minWidth: 160 }}>
              <option value="all">All Statuses</option>
              {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {filteredEnquiries.length > 0 ? (
            filteredEnquiries.map((enq) => (
              <div key={enq.id} style={{ padding: 18, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
                      <span style={{ padding: '3px 8px', borderRadius: 4, background: 'rgba(255,23,79,0.16)', color: '#FF174F', fontFamily: 'monospace', fontSize: '0.7rem' }}>
                        {enq.enquiryCode || enq.id}
                      </span>
                      {enq.productName && (
                        <span style={{ padding: '3px 8px', borderRadius: 4, background: 'rgba(52,211,153,0.12)', color: '#34D399', fontFamily: 'monospace', fontSize: '0.7rem' }}>
                          PRODUCT: {enq.productName}
                        </span>
                      )}
                      <span style={{ fontFamily: 'monospace', fontSize: '0.7rem', color: '#92929B' }}>
                        {new Date(enq.createdAt).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <h4 style={{ margin: '0 0 4px', color: '#fff', fontSize: '1.08rem' }}>{enq.title}</h4>
                    <div style={{ color: '#92929B', fontSize: '0.82rem', marginBottom: 6 }}>
                      {enq.name} ({enq.email}) {enq.phone ? `• ${enq.phone}` : ''} {enq.company ? `• ${enq.company}` : ''} {enq.budget ? `• Budget: ${enq.budget}` : ''}
                    </div>
                    <p style={{ margin: 0, color: '#D4D4DC', fontSize: '0.88rem', lineHeight: 1.5 }}>{enq.description}</p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 190 }}>
                    <select
                      value={enq.status || 'New'}
                      onChange={async (e) => {
                        await api.updateEnquiry(enq.id, { status: e.target.value });
                        notify(`Enquiry status updated to "${e.target.value}".`);
                        loadAll();
                      }}
                      style={fieldStyle}
                    >
                      {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    {!enq.convertedProjectId && onConvertToProject && (
                      <button
                        type="button"
                        onClick={async () => {
                          await api.updateEnquiry(enq.id, { convertToProject: true, status: 'Converted' });
                          notify('Converted to active Project.');
                          loadAll();
                        }}
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '7px 12px', borderRadius: 6, border: '1px solid rgba(52,211,153,0.35)', background: 'rgba(52,211,153,0.1)', color: '#34D399', fontSize: '0.76rem', cursor: 'pointer' }}
                      >
                        <ExternalLink size={12} /> Convert to Project
                      </button>
                    )}
                  </div>
                </div>

                {/* Internal Admin Notes */}
                <div style={{ display: 'flex', gap: 8, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <input
                    value={notesDrafts[enq.id] ?? (enq.internalNotes || '')}
                    onChange={(e) => setNotesDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))}
                    placeholder="Add internal team note..."
                    style={fieldStyle}
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await api.updateEnquiry(enq.id, { internalNotes: notesDrafts[enq.id] ?? (enq.internalNotes || '') });
                      notify('Internal note saved.');
                      loadAll();
                    }}
                    style={{ padding: '8px 14px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.14)', background: '#111116', color: '#fff', fontSize: '0.78rem', cursor: 'pointer', flexShrink: 0 }}
                  >
                    Save Note
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div style={{ padding: 40, textAlign: 'center', color: '#92929B', borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
              No software enquiries recorded yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
