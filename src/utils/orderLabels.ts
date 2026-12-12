import type { CheckoutPayload, OrderStatus, PaymentStatus } from '../types';

export const ORDER_STATUS: Record<OrderStatus, string> = {
  pending: 'Received', confirmed: 'Confirmed', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled',
};
export const PAYMENT_STATUS: Record<PaymentStatus, string> = { unpaid: 'Not paid yet', paid: 'Paid', failed: 'Payment failed', refunded: 'Refunded' };
export const PAYMENT_METHOD: Record<CheckoutPayload['paymentMethod'], string> = {
  card: 'Card (Paystack)', transfer: 'Bank transfer', pay_on_delivery: 'Pay on delivery',
};
