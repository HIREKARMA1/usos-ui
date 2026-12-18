import { api } from '@/lib/api';

export type PayuInitiate = {
  action: string;
  params: Record<string, string>;
};

/**
 * Posts the signed form to PayU as a real browser form POST (full-page redirect).
 * It must not use fetch/XHR. The hash is computed by the backend; no secret is handled here.
 */
export function submitPayuForm({ action, params }: PayuInitiate): void {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = action;
  form.style.display = 'none';
  Object.entries(params).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

/** Ask the backend to sign the order, then hand the browser over to PayU. */
export async function startPayuPayment(orderId: string): Promise<void> {
  const checkout = await api.initiatePayu(orderId);
  submitPayuForm(checkout);
}
