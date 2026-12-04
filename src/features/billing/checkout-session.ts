import type { CheckoutRequest } from './api';

export interface CheckoutAttempt {
  checkoutId: string;
  body: CheckoutRequest;
  staffId: string;
}
export type CheckoutSession =
  | { state: 'pending'; attempt: CheckoutAttempt }
  | { state: 'recorded' | 'complete'; invoiceId?: string }
  | { state: 'review'; checkoutId?: string };

const storageKey = (orderId: string) => `csms.checkout.${orderId}`;

export function readCheckoutSession(orderId: string): CheckoutSession | null {
  try {
    const raw = sessionStorage.getItem(storageKey(orderId));
    return raw ? (JSON.parse(raw) as CheckoutSession) : null;
  } catch {
    return null;
  }
}

export function saveCheckoutSession(
  orderId: string,
  session: CheckoutSession | null,
) {
  if (session)
    sessionStorage.setItem(storageKey(orderId), JSON.stringify(session));
  else sessionStorage.removeItem(storageKey(orderId));
}
