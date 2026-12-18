import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import {
  calculateCartTotals,
  calculateProductLinePricing,
  normalizePackages,
} from '../../shared/pricingCalculator.js';
import { CartContext } from '../utils/commerceHelpers.js';

const CART_STORAGE_KEY = 'aw_cart_v1';
const CART_SESSION_KEY = 'aw_cart_session_v1';

function getOrCreateCartSessionKey() {
  if (typeof window === 'undefined') return '';
  try {
    let existing = window.localStorage.getItem(CART_SESSION_KEY);
    if (!existing || existing.length < 10) {
      const rand = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      existing = `cs_${rand}`;
      window.localStorage.setItem(CART_SESSION_KEY, existing);
    }
    return existing;
  } catch {
    return '';
  }
}

function readStoredCart() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredCart(items) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items || []));
  } catch {
    // ignore storage quota failure
  }
}

export function CartProvider({ children, products = [], showToast }) {
  const [items, setItems] = useState(() => readStoredCart());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [checkoutCartOpen, setCheckoutCartOpen] = useState(false);
  const [validating, setValidating] = useState(false);
  const [priceChangedNotice, setPriceChangedNotice] = useState('');
  const [cartSessionKey] = useState(() => getOrCreateCartSessionKey());

  const productsById = useMemo(() => {
    const map = new Map();
    for (const p of products || []) {
      if (p?.id) map.set(p.id, p);
      if (p?.slug) map.set(p.slug, p);
    }
    return map;
  }, [products]);

  const enrichItemsWithLiveCatalog = useCallback(
    (rawItems) => {
      const enriched = [];
      for (const item of rawItems || []) {
        const liveProduct = productsById.get(item.productId) || productsById.get(item.productSlug);
        const targetProduct = liveProduct || item.productSnapshot;
        if (!targetProduct) continue;
        if (liveProduct && (liveProduct.publishStatus !== 'published' || liveProduct.published === false)) {
          continue;
        }
        const line = calculateProductLinePricing(targetProduct, item.packageId || item.packageName, 1);
        if (!line.isPurchasable) continue;
        const activePackages = normalizePackages(targetProduct, { includeInactive: false });
        enriched.push({
          key: `${targetProduct.id}::${line.packageId}`,
          productId: targetProduct.id,
          productSlug: targetProduct.slug || targetProduct.id,
          productName: targetProduct.name,
          category: targetProduct.category || '',
          division: targetProduct.division || 'software',
          thumbnail: targetProduct.thumbnailUrl || targetProduct.thumbnail || item.thumbnail || '',
          packageId: line.packageId,
          packageName: line.packageName,
          packageDescription: line.packageDescription,
          features: line.packageFeatures,
          availablePackages: activePackages,
          requireRequirements: Boolean(targetProduct.requireRequirements),
          unitPriceInr: line.unitPriceInr,
          unitPricePaise: line.unitPricePaise,
          subtotalPaise: line.subtotalPaise,
          subtotalInr: line.subtotalInr,
          taxMode: line.taxMode,
          taxRatePercent: line.taxRatePercent,
          gstNote: line.gstNote,
          taxPaise: line.taxPaise,
          taxInr: line.taxInr,
          lineTotalPaise: line.totalPaise,
          lineTotalInr: line.totalInr,
          formatted: line.formatted,
          isPurchasable: true,
          subtotalPaiseRaw: line.subtotalPaise,
          taxPaiseRaw: line.taxPaise,
          totalPaise: line.totalPaise,
          requirements: item.requirements || '',
          expectedUnitPricePaise: item.expectedUnitPricePaise ?? line.unitPricePaise,
          productSnapshot: targetProduct,
        });
      }
      return enriched;
    },
    [productsById]
  );

  const enrichedItems = useMemo(() => enrichItemsWithLiveCatalog(items), [items, enrichItemsWithLiveCatalog]);

  const pricingSummary = useMemo(
    () =>
      calculateCartTotals(
        enrichedItems.map((it) => ({
          isPurchasable: true,
          subtotalPaise: it.subtotalPaise,
          taxPaise: it.taxPaise,
          totalPaise: it.lineTotalPaise,
        }))
      ),
    [enrichedItems]
  );

  const refreshCartFromServer = useCallback(async () => {
    const current = readStoredCart();
    if (current.length === 0) return { priceChanged: false, validItems: [] };
    setValidating(true);
    try {
      const res = await api.validateCart(
        current.map((it) => ({
          productId: it.productId,
          packageId: it.packageId,
          packageName: it.packageName,
          expectedUnitPricePaise: it.expectedUnitPricePaise ?? it.unitPricePaise,
          requirements: it.requirements || '',
        }))
      );
      if (res?.priceChanged) {
        setPriceChangedNotice('One or more package prices were updated from the server. Please review your updated total before checkout.');
      }
      const nextItems = (res?.validItems || []).map((vi) => ({
        key: `${vi.productId}::${vi.packageId}`,
        productId: vi.productId,
        productSlug: vi.productSlug,
        productName: vi.productName,
        thumbnail: vi.thumbnail,
        packageId: vi.packageId,
        packageName: vi.packageName,
        unitPricePaise: vi.unitPricePaise,
        expectedUnitPricePaise: vi.unitPricePaise,
        requirements: vi.requirements || '',
        productSnapshot: productsById.get(vi.productId) || null,
      }));
      setItems(nextItems);
      writeStoredCart(nextItems);
      return res;
    } catch {
      return { priceChanged: false, validItems: enrichedItems };
    } finally {
      setValidating(false);
    }
  }, [enrichedItems, productsById]);

  useEffect(() => {
    const current = readStoredCart();
    if (current.length === 0 || products.length === 0) return undefined;
    const t = setTimeout(() => {
      refreshCartFromServer();
    }, 0);
    return () => clearTimeout(t);
  }, [products.length]);

  const syncCartToServer = useCallback(async (nextList) => {
    try {
      await api.saveServerCart(
        nextList.map((it) => ({
          productId: it.productId,
          packageId: it.packageId,
          requirements: it.requirements || '',
          expectedUnitPricePaise: it.unitPricePaise,
        })),
        cartSessionKey
      );
    } catch {
      // keep local cart working even offline
    }
  }, [cartSessionKey]);

  const addToCart = useCallback(
    ({ product, packageId = '', packageName = '', requirements = '', openCartDrawer = false }) => {
      if (!product || product.publishStatus !== 'published' || product.published === false) {
        if (showToast) showToast('This product is currently unavailable for purchase.');
        return { added: false, reason: 'Unavailable product' };
      }

      const line = calculateProductLinePricing(product, packageId || packageName, 1);
      if (!line.isPurchasable) {
        if (showToast) showToast(line.invalidReason || 'Select a priced package tier or request a custom quotation.');
        return { added: false, reason: line.invalidReason };
      }

      const itemKey = `${product.id}::${line.packageId}`;
      const existingList = readStoredCart();
      const existingIdx = existingList.findIndex(
        (i) => i.key === itemKey || (i.productId === product.id && i.packageId === line.packageId)
      );

      if (existingIdx > -1) {
        if (requirements && existingList[existingIdx].requirements !== requirements) {
          const updated = existingList.map((it, idx) =>
            idx === existingIdx ? { ...it, requirements } : it
          );
          setItems(updated);
          writeStoredCart(updated);
          syncCartToServer(updated);
        }
        if (showToast) showToast(`${product.name} (${line.packageName}) is already in your cart.`);
        if (openCartDrawer) setDrawerOpen(true);
        return { added: false, duplicate: true, line };
      }

      const nextEntry = {
        key: itemKey,
        productId: product.id,
        productSlug: product.slug || product.id,
        productName: product.name,
        thumbnail: product.thumbnailUrl || product.thumbnail || '',
        packageId: line.packageId,
        packageName: line.packageName,
        unitPricePaise: line.unitPricePaise,
        expectedUnitPricePaise: line.unitPricePaise,
        requirements: String(requirements || '').trim(),
        productSnapshot: product,
      };
      const nextList = [...existingList, nextEntry];
      setItems(nextList);
      writeStoredCart(nextList);
      syncCartToServer(nextList);
      if (showToast) showToast(`Added ${product.name} (${line.packageName} — ${line.formatted.unitPrice}) to cart.`);
      if (openCartDrawer) setDrawerOpen(true);
      return { added: true, line };
    },
    [showToast, syncCartToServer]
  );

  const updateItemPackage = useCallback(
    (itemKey, nextPackageId) => {
      const current = readStoredCart();
      const target = current.find((it) => it.key === itemKey || it.productId === itemKey);
      if (!target) return;
      const product = productsById.get(target.productId) || target.productSnapshot;
      if (!product) return;
      const line = calculateProductLinePricing(product, nextPackageId, 1);
      if (!line.isPurchasable) return;
      const nextKey = `${product.id}::${line.packageId}`;
      const deduped = current.filter((it) => it.key !== nextKey || it.key === itemKey);
      const nextList = deduped.map((it) =>
        it.key === itemKey
          ? {
              ...it,
              key: nextKey,
              packageId: line.packageId,
              packageName: line.packageName,
              unitPricePaise: line.unitPricePaise,
              expectedUnitPricePaise: line.unitPricePaise,
              productSnapshot: product,
            }
          : it
      );
      setItems(nextList);
      writeStoredCart(nextList);
      syncCartToServer(nextList);
    },
    [productsById, syncCartToServer]
  );

  const removeItem = useCallback(
    (itemKey) => {
      const nextList = readStoredCart().filter((it) => it.key !== itemKey && it.productId !== itemKey);
      setItems(nextList);
      writeStoredCart(nextList);
      syncCartToServer(nextList);
    },
    [syncCartToServer]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setPriceChangedNotice('');
    writeStoredCart([]);
    syncCartToServer([]);
  }, [syncCartToServer]);

  const value = {
    items: enrichedItems,
    itemCount: enrichedItems.length,
    pricingSummary,
    validating,
    priceChangedNotice,
    dismissPriceNotice: () => setPriceChangedNotice(''),
    drawerOpen,
    openDrawer: () => {
      setDrawerOpen(true);
      refreshCartFromServer();
    },
    closeDrawer: () => setDrawerOpen(false),
    checkoutCartOpen,
    openCartCheckout: async () => {
      await refreshCartFromServer();
      setDrawerOpen(false);
      setCheckoutCartOpen(true);
    },
    closeCartCheckout: () => setCheckoutCartOpen(false),
    addToCart,
    updateItemPackage,
    removeItem,
    clearCart,
    refreshCartFromServer,
    cartSessionKey,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
