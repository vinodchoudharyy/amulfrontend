import { Capacitor } from '@capacitor/core';

const configuredApiBase = import.meta.env.VITE_API_BASE;
export const API_BASE = (configuredApiBase || (import.meta.env.DEV
  ? 'http://localhost:5000'
  : Capacitor.isNativePlatform()
    ? 'https://amulbackend-8fff.onrender.com'
    : '')).replace(/\/+$/, '');

export async function apiFetch(path, opts) {
  let res = await fetch(API_BASE + path, Object.assign({ credentials: 'include' }, opts || {}));
  if (res.status === 401) {
    const r = await fetch(API_BASE + '/api/auth/refresh', { method: 'POST', credentials: 'include' });
    if (r.ok) res = await fetch(API_BASE + path, Object.assign({ credentials: 'include' }, opts || {}));
  }
  return res;
}

export function showToastById(id, msg, ms) {
  const t = document.getElementById(id);
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), ms || 2000);
}

export function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => reject(new Error('Failed to load payment checkout'));
    document.body.appendChild(s);
  });
}
