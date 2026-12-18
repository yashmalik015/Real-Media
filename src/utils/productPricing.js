import {
  calculateProductLinePricing,
  formatInr,
  formatInrFromPaise,
  normalizePackages,
  parseCurrencyToNumber,
  resolveTaxConfig,
} from '../../shared/pricingCalculator.js';

export {
  calculateProductLinePricing,
  formatInr,
  formatInrFromPaise,
  normalizePackages,
  parseCurrencyToNumber,
  resolveTaxConfig,
};

/**
 * Formats product price for cards, hero, sticky summary, and modals.
 * Priority:
 *  1) Selected package price (if selectedPackageIdOrName is passed, OR active packages exist)
 *  2) Product base price when no active package is configured
 */
export function formatProductPriceDisplay(product, selectedPackageIdOrName = '') {
  if (!product) {
    return {
      main: 'Custom Quote',
      label: 'Tailored Pricing',
      compareAt: null,
      cycle: '',
      gst: '',
      numericPrice: 0,
      packageId: null,
      packageName: '',
      breakdown: null,
    };
  }

  const p = product.pricing || {};
  const type = p.type || product.pricingType || 'custom_quote';
  const activePackages = normalizePackages(product, { includeInactive: false });
  const plus = !selectedPackageIdOrName && activePackages.length === 0 && p.plusSuffix ? '+' : '';
  const cycleMap = { one_time: 'One-Time Build', monthly: '/ Month', yearly: '/ Year' };
  const cycle = cycleMap[p.billingCycle] || '';
  const tax = resolveTaxConfig(product);
  const gst = tax.note || '';

  // When a specific package is requested, OR when packages exist and base price wasn't custom_quote
  if (activePackages.length > 0 && (selectedPackageIdOrName || type !== 'custom_quote')) {
    const line = calculateProductLinePricing(product, selectedPackageIdOrName || activePackages[0].id);
    if (line.isPurchasable) {
      const formatted = `${formatInr(line.unitPriceInr)}${plus}`;
      const compareAt = line.originalPriceInr ? formatInr(line.originalPriceInr) : null;
      const label = selectedPackageIdOrName || activePackages.length === 1
        ? `${line.packageName} Package`
        : 'Starting From';
      return {
        main: formatted,
        label,
        compareAt,
        cycle,
        gst,
        numericPrice: line.unitPriceInr,
        packageId: line.packageId,
        packageName: line.packageName,
        breakdown: line,
      };
    }
  }

  const num = parseCurrencyToNumber(p.currentPrice ?? product.price);
  const orig = parseCurrencyToNumber(p.originalPrice);

  if (type === 'custom_quote' || !num || num <= 0) {
    return {
      main: 'Custom Quote',
      label: 'Scope-Based Pricing',
      compareAt: null,
      cycle: '',
      gst,
      numericPrice: 0,
      packageId: null,
      packageName: '',
      breakdown: null,
    };
  }

  const breakdown = calculateProductLinePricing(product, '');
  const formatted = `${formatInr(num)}${plus}`;
  const compareAt = orig > num ? formatInr(orig) : null;
  const label = type === 'fixed' ? 'Fixed Package' : 'Starting From';
  return {
    main: formatted,
    label,
    compareAt,
    cycle,
    gst,
    numericPrice: num,
    packageId: breakdown.packageId,
    packageName: breakdown.packageName,
    breakdown,
  };
}
