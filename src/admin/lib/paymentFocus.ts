export type PaymentFocusPayload = {
  source: 'learner-add' | 'learner-import';
  email?: string;
  className?: string;
};

const KEY = 'elingway_payment_focus';

export function setPaymentFocus(payload: PaymentFocusPayload) {
  if (typeof sessionStorage === 'undefined') return;
  sessionStorage.setItem(KEY, JSON.stringify(payload));
}

export function consumePaymentFocus(): PaymentFocusPayload | null {
  if (typeof sessionStorage === 'undefined') return null;
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return null;
  sessionStorage.removeItem(KEY);
  try {
    return JSON.parse(raw) as PaymentFocusPayload;
  } catch {
    return null;
  }
}
