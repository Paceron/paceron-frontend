import { statusGroupOf } from './payment-status.js';

// Qué hacer con la respuesta de POST /payments: el backend contesta 200 también
// cuando Mercado Pago rechaza o deja el pago en revisión. Ante un estado
// desconocido no se afirma ni que se pagó ni que falló.
export function paymentOutcome(status) {
  const group = statusGroupOf(status);
  if (group === 'approved') return 'approved';
  if (group === 'rejected' || group === 'refunded') return 'rejected';
  return 'pending';
}

export const PAYMENT_OUTCOME_COPY = {
  rejected: {
    title: 'El pago fue rechazado',
    detail: 'No se te cobró nada. Revisá los datos de la tarjeta o probá con otra.',
  },
  pending: {
    title: 'Tu pago está en proceso',
    detail: 'Tu pago está en proceso, te avisamos cuando se acredite.',
  },
};
