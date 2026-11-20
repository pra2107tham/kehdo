// Payment is its own screen, but the conversation it belongs to lives on the
// voice screen underneath it. expo-router keeps that screen mounted when we
// push, so the WebSocket survives; this just carries the result back.
let pending: (() => void) | null = null;

export function awaitPayment(onPaid: () => void): void {
  pending = onPaid;
}

export function paymentSucceeded(): void {
  const cb = pending;
  pending = null;
  cb?.();
}

export function paymentCancelled(): void {
  pending = null;
}
