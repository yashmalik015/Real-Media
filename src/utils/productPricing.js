export function formatProductPriceDisplay(product) {
  if (!product) {
    return { main: 'Custom Quote', label: 'Tailored Pricing', compareAt: null, cycle: '', gst: '' };
  }
  const p = product.pricing || {};
  const type = p.type || product.pricingType || 'custom_quote';
  const num = Number(p.currentPrice ?? (String(product.price || '').replace(/[^0-9.]/g, '') || 0));
  const orig = Number(p.originalPrice || 0);
  const plus = p.plusSuffix ? '+' : '';
  const cycleMap = { one_time: 'One-Time Build', monthly: '/ Month', yearly: '/ Year' };
  const cycle = cycleMap[p.billingCycle] || '';
  const gst = p.gstNote || '';

  if (type === 'custom_quote' || (!num && num !== 0) || num <= 0) {
    return { main: 'Custom Quote', label: 'Scope-Based Pricing', compareAt: null, cycle: '', gst };
  }

  const formatted = `₹${num.toLocaleString('en-IN')}${plus}`;
  const compareAt = orig > num ? `₹${orig.toLocaleString('en-IN')}` : null;
  const label = type === 'fixed' ? 'Fixed Package' : 'Starting From';
  return { main: formatted, label, compareAt, cycle, gst };
}
