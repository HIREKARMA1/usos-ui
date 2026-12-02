declare global {
  interface Window {
    Cashfree?: (options: { mode: 'sandbox' | 'production' }) => {
      checkout: (options: {
        paymentSessionId: string;
        redirectTarget?: '_self' | '_blank' | '_top' | '_modal';
      }) => Promise<{ error?: { message?: string } } | undefined>;
    };
  }
}

export function loadCashfreeScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }
    if (window.Cashfree) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src*="sdk.cashfree.com/js/v3/cashfree.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Cashfree)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Cashfree));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function openCashfreeCheckout(opts: {
  paymentSessionId: string;
  mode?: 'sandbox' | 'production';
}): Promise<void> {
  const ok = await loadCashfreeScript();
  if (!ok || !window.Cashfree) {
    throw new Error('Could not load Cashfree Checkout. Check your network and try again.');
  }
  const cashfree = window.Cashfree({ mode: opts.mode || 'sandbox' });
  const result = await cashfree.checkout({
    paymentSessionId: opts.paymentSessionId,
    redirectTarget: '_self',
  });
  if (result?.error?.message) {
    throw new Error(result.error.message);
  }
}
