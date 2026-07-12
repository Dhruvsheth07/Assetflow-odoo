/**
 * AssetFlow — Centralized Toast System
 * ------------------------------------
 * Single source of truth for all notification toasts.
 * Wraps react-hot-toast with consistent duration, styling
 * and semantic variants. Import `showToast` everywhere instead
 * of calling `toast.*` directly.
 */
import toast from 'react-hot-toast';

export const showToast = {
  /** Green — operation succeeded */
  success: (msg: string) =>
    toast.success(msg, {
      id: msg, // dedup identical messages
      duration: 3500,
    }),

  /** Red — error or rejection */
  error: (msg: string) =>
    toast.error(msg, {
      id: msg,
      duration: 5000,
    }),

  /** Amber — warning / non-blocking notice */
  warn: (msg: string) =>
    toast(msg, {
      id: msg,
      duration: 4500,
      icon: '⚠️',
    }),

  /** Blue/accent — informational */
  info: (msg: string) =>
    toast(msg, {
      id: msg,
      duration: 3500,
      icon: 'ℹ️',
    }),
};

export default showToast;
