// Shared authoritative INR pricing, package normalization & GST calculation engine.
// Imported by both Node.js backend routes and React frontend components so
// UI previews and server-side Razorpay totals never drift.

export function parseCurrencyToNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }
  if (value === undefined || value === null) return 0;
  const cleaned = String(value).replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function rupeesToPaise(rupees) {
  const num = Number(rupees);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num * 100);
}

export function paiseToRupees(paise) {
  const num = Number(paise);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num) / 100;
}

export function formatInrFromPaise(paise, { alwaysDecimals = false, withSymbol = true } = {}) {
  const numPaise = Math.round(Number(paise) || 0);
  const sign = numPaise < 0 ? '-' : '';
  const absPaise = Math.abs(numPaise);
  const rupees = absPaise / 100;
  const hasCents = absPaise % 100 !== 0;
  const formatted = rupees.toLocaleString('en-IN', {
    minimumFractionDigits: alwaysDecimals || hasCents ? 2 : 0,
    maximumFractionDigits: alwaysDecimals || hasCents ? 2 : 0,
  });
  return `${sign}${withSymbol ? '₹' : ''}${formatted}`;
}

export function formatInr(rupees, opts = {}) {
  return formatInrFromPaise(rupeesToPaise(rupees), opts);
}

export function slugifyPackageKey(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/(^_|_$)/g, '');
}

/**
 * Normalizes product packages from product.pricing.packages or legacy product.plans.
 * Ensures every tier has a deterministic id, numeric priceInr, displayOrder, and active flag.
 */
export function normalizePackages(product, { includeInactive = false } = {}) {
  if (!product) return [];
  const rawList =
    Array.isArray(product.pricing?.packages) && product.pricing.packages.length > 0
      ? product.pricing.packages
      : Array.isArray(product.plans)
        ? product.plans
        : [];

  const seenIds = new Set();
  const normalized = rawList
    .map((pk, idx) => {
      if (!pk || typeof pk !== 'object') return null;
      const name = String(pk.name || pk.title || '').trim();
      const priceInr = parseCurrencyToNumber(pk.priceInr ?? pk.price ?? 0);
      const originalPriceInr = parseCurrencyToNumber(pk.originalPriceInr ?? pk.originalPrice ?? 0);
      const baseKey = slugifyPackageKey(pk.id || name) || `tier_${idx + 1}`;
      let pkgId = baseKey.startsWith('pkg_') ? baseKey : `pkg_${baseKey}`;
      if (seenIds.has(pkgId)) {
        pkgId = `${pkgId}_${idx + 1}`;
      }
      seenIds.add(pkgId);

      const features = Array.isArray(pk.features)
        ? pk.features.map((f) => String(f || '').trim()).filter(Boolean)
        : typeof pk.featuresText === 'string'
          ? pk.featuresText.split('\n').map((s) => s.trim()).filter(Boolean)
          : [];

      const displayOrder = Number.isFinite(Number(pk.displayOrder)) ? Number(pk.displayOrder) : idx;
      const active = pk.active !== false && pk.status !== 'inactive';

      return {
        id: pkgId,
        name: name || `Tier ${idx + 1}`,
        priceInr,
        price: priceInr > 0 ? formatInr(priceInr) : String(pk.price || ''),
        originalPriceInr: originalPriceInr > priceInr ? originalPriceInr : null,
        description: String(pk.description || '').trim(),
        features,
        displayOrder,
        active,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return includeInactive ? normalized : normalized.filter((pk) => pk.active && pk.priceInr > 0);
}

/**
 * Resolves structured tax config from product.pricing.taxConfig or legacy gstNote string.
 * Supports: exclusive (default 18% GST), inclusive, or exempt (0%).
 */
export function resolveTaxConfig(product) {
  const pricing = product?.pricing || {};
  const explicit = pricing.taxConfig && typeof pricing.taxConfig === 'object' ? pricing.taxConfig : null;
  const noteRaw = String(explicit?.note ?? pricing.gstNote ?? '').trim();

  if (explicit && ['exclusive', 'inclusive', 'exempt'].includes(explicit.mode)) {
    const rate = explicit.mode === 'exempt' ? 0 : Math.max(0, Math.min(100, Number(explicit.ratePercent ?? 18) || 0));
    const defaultNote =
      explicit.mode === 'exempt'
        ? 'GST Exempt'
        : explicit.mode === 'inclusive'
          ? `Inclusive of ${rate}% GST`
          : `Exclusive of ${rate}% GST`;
    return {
      mode: explicit.mode,
      ratePercent: rate,
      note: noteRaw || defaultNote,
    };
  }

  // Infer from legacy gstNote text if structured taxConfig wasn't saved yet
  if (!noteRaw) {
    return { mode: 'exempt', ratePercent: 0, note: '' };
  }
  if (/exempt|no\s*gst|tax[\s-]*free|0\s*%/i.test(noteRaw)) {
    return { mode: 'exempt', ratePercent: 0, note: noteRaw };
  }
  const pctMatch = noteRaw.match(/(\d+(?:\.\d+)?)\s*%/);
  const parsedRate = pctMatch ? Number(pctMatch[1]) : 18;
  if (/inclusive|incl\.?/i.test(noteRaw)) {
    return { mode: 'inclusive', ratePercent: parsedRate, note: noteRaw };
  }
  return { mode: 'exclusive', ratePercent: parsedRate, note: noteRaw };
}

/**
 * Find matching active package by id or case-insensitive name.
 */
export function findProductPackage(product, packageIdOrName, { fallbackToFirst = true } = {}) {
  const packages = normalizePackages(product, { includeInactive: false });
  if (packages.length === 0) return { packages, matched: null, explicitInvalid: false };

  const target = String(packageIdOrName || '').trim();
  if (!target) {
    return {
      packages,
      matched: fallbackToFirst ? packages[0] : null,
      explicitInvalid: false,
    };
  }

  const lower = target.toLowerCase();
  const slug = slugifyPackageKey(target);
  const found = packages.find(
    (pk) =>
      pk.id.toLowerCase() === lower ||
      slugifyPackageKey(pk.id) === slug ||
      pk.name.toLowerCase() === lower ||
      slugifyPackageKey(pk.name) === slug
  );

  return {
    packages,
    matched: found || null,
    explicitInvalid: !found,
  };
}

/**
 * Authoritative line pricing calculation in integer paise.
 * Priority:
 *  1) Selected package DB price (if product configures active packages)
 *  2) Product base price (only if no active packages exist)
 */
export function calculateProductLinePricing(product, packageIdOrName = '', quantity = 1) {
  const tax = resolveTaxConfig(product);
  const qty = Math.max(1, Math.min(50, Math.floor(Number(quantity) || 1)));
  const { packages, matched, explicitInvalid } = findProductPackage(product, packageIdOrName, {
    fallbackToFirst: true,
  });

  if (!product) {
    return {
      isPurchasable: false,
      invalidReason: 'Product not found.',
      packageId: null,
      packageName: '',
      unitPriceInr: 0,
      unitPricePaise: 0,
      subtotalPaise: 0,
      taxPaise: 0,
      totalPaise: 0,
      subtotalInr: 0,
      taxInr: 0,
      totalInr: 0,
      taxMode: tax.mode,
      taxRatePercent: tax.ratePercent,
      gstNote: tax.note,
    };
  }

  if (packages.length > 0 && explicitInvalid) {
    return {
      isPurchasable: false,
      invalidReason: 'Invalid or inactive package tier selected.',
      packageId: null,
      packageName: '',
      unitPriceInr: 0,
      unitPricePaise: 0,
      subtotalPaise: 0,
      taxPaise: 0,
      totalPaise: 0,
      subtotalInr: 0,
      taxInr: 0,
      totalInr: 0,
      taxMode: tax.mode,
      taxRatePercent: tax.ratePercent,
      gstNote: tax.note,
    };
  }

  let unitPriceInr = 0;
  let originalPriceInr = null;
  let packageId = null;
  let packageName = '';
  let packageDescription = '';
  let packageFeatures = [];

  if (matched) {
    unitPriceInr = matched.priceInr;
    originalPriceInr = matched.originalPriceInr;
    packageId = matched.id;
    packageName = matched.name;
    packageDescription = matched.description;
    packageFeatures = matched.features;
  } else {
    const pricing = product.pricing || {};
    const pricingType = pricing.type || product.pricingType || 'custom_quote';
    if (pricingType === 'custom_quote') {
      return {
        isPurchasable: false,
        invalidReason: 'This solution uses custom quotation pricing.',
        packageId: null,
        packageName: 'Custom Quote',
        unitPriceInr: 0,
        unitPricePaise: 0,
        subtotalPaise: 0,
        taxPaise: 0,
        totalPaise: 0,
        subtotalInr: 0,
        taxInr: 0,
        totalInr: 0,
        taxMode: tax.mode,
        taxRatePercent: tax.ratePercent,
        gstNote: tax.note,
      };
    }
    unitPriceInr = parseCurrencyToNumber(pricing.currentPrice ?? product.price);
    const baseOrig = parseCurrencyToNumber(pricing.originalPrice);
    originalPriceInr = baseOrig > unitPriceInr ? baseOrig : null;
    packageId = 'base';
    packageName = pricingType === 'fixed' ? 'Standard Fixed Package' : 'Base Package';
    packageDescription = product.shortDescription || '';
    packageFeatures = Array.isArray(product.features) ? product.features : [];
  }

  if (!unitPriceInr || unitPriceInr <= 0) {
    return {
      isPurchasable: false,
      invalidReason: 'Product price is not configured for instant checkout.',
      packageId,
      packageName,
      unitPriceInr: 0,
      unitPricePaise: 0,
      subtotalPaise: 0,
      taxPaise: 0,
      totalPaise: 0,
      subtotalInr: 0,
      taxInr: 0,
      totalInr: 0,
      taxMode: tax.mode,
      taxRatePercent: tax.ratePercent,
      gstNote: tax.note,
    };
  }

  const unitPricePaise = rupeesToPaise(unitPriceInr) * qty;
  let subtotalPaise = unitPricePaise;
  let taxPaise = 0;
  let totalPaise = unitPricePaise;

  if (tax.mode === 'exclusive' && tax.ratePercent > 0) {
    subtotalPaise = unitPricePaise;
    taxPaise = Math.round((subtotalPaise * tax.ratePercent) / 100);
    totalPaise = subtotalPaise + taxPaise;
  } else if (tax.mode === 'inclusive' && tax.ratePercent > 0) {
    totalPaise = unitPricePaise;
    subtotalPaise = Math.round((totalPaise * 100) / (100 + tax.ratePercent));
    taxPaise = totalPaise - subtotalPaise;
  }

  return {
    isPurchasable: true,
    invalidReason: '',
    quantity: qty,
    packageId,
    packageName,
    packageDescription,
    packageFeatures,
    unitPriceInr,
    unitPricePaise,
    originalPriceInr,
    subtotalPaise,
    taxPaise,
    totalPaise,
    subtotalInr: paiseToRupees(subtotalPaise),
    taxInr: paiseToRupees(taxPaise),
    totalInr: paiseToRupees(totalPaise),
    taxMode: tax.mode,
    taxRatePercent: tax.ratePercent,
    gstNote: tax.note,
    formatted: {
      unitPrice: formatInrFromPaise(unitPricePaise),
      subtotal: formatInrFromPaise(subtotalPaise, { alwaysDecimals: taxPaise > 0 && taxPaise % 100 !== 0 }),
      tax: formatInrFromPaise(taxPaise, { alwaysDecimals: true }),
      total: formatInrFromPaise(totalPaise, { alwaysDecimals: taxPaise > 0 && totalPaise % 100 !== 0 }),
      originalPrice: originalPriceInr ? formatInr(originalPriceInr) : null,
    },
  };
}

export function calculateCartTotals(lineBreakdowns = []) {
  const validLines = (lineBreakdowns || []).filter((l) => l && l.isPurchasable);
  const subtotalPaise = validLines.reduce((sum, l) => sum + (Number(l.subtotalPaise) || 0), 0);
  const taxPaise = validLines.reduce((sum, l) => sum + (Number(l.taxPaise) || 0), 0);
  const totalPaise = validLines.reduce((sum, l) => sum + (Number(l.totalPaise) || 0), 0);
  const showDecimals = totalPaise % 100 !== 0 || taxPaise % 100 !== 0;

  return {
    currency: 'INR',
    itemCount: validLines.length,
    subtotalPaise,
    taxPaise,
    totalPaise,
    subtotalInr: paiseToRupees(subtotalPaise),
    taxInr: paiseToRupees(taxPaise),
    totalInr: paiseToRupees(totalPaise),
    formatted: {
      subtotal: formatInrFromPaise(subtotalPaise, { alwaysDecimals: showDecimals }),
      tax: formatInrFromPaise(taxPaise, { alwaysDecimals: true }),
      total: formatInrFromPaise(totalPaise, { alwaysDecimals: showDecimals }),
    },
  };
}
