export interface PaymentGateway {
  charge(input: { amountCents: number; token: string; orderId: string }): Promise<{ chargeId: string }>;
}
