import { createContext, useContext } from 'react';

export const CartContext = createContext(null);

export function useCart() {
  return useContext(CartContext);
}

const LAST_ORDER_KEY = 'aw_last_order_v1';

export function loadRazorpaySdk() {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function saveOrderReceiptCache(order, accessToken = '') {
  if (typeof window === 'undefined' || !order?.id) return;
  try {
    window.localStorage.setItem(
      LAST_ORDER_KEY,
      JSON.stringify({
        order,
        accessToken: accessToken || '',
        savedAt: new Date().toISOString(),
      })
    );
  } catch {
    // ignore storage quota failure
  }
}

export function readOrderReceiptCache(orderId = '') {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!orderId || parsed?.order?.id === orderId || parsed?.order?.orderCode === orderId) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
