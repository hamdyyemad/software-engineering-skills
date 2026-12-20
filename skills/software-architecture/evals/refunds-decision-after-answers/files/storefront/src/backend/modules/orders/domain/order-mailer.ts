/** Port owned by orders; answered in composition.ts by the notifications module. */
export interface OrderMailer {
  orderConfirmed(to: string, orderId: string): Promise<void>;
}
