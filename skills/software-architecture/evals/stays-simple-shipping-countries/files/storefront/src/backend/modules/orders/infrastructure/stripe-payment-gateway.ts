import Stripe from "stripe";
import type { PaymentGateway } from "../domain/payment-gateway";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "");

export class StripePaymentGateway implements PaymentGateway {
  async charge(input: { amountCents: number; token: string; orderId: string }) {
    const intent = await stripe.paymentIntents.create({
      amount: input.amountCents,
      currency: "usd",
      payment_method: input.token,
      confirm: true,
      metadata: { orderId: input.orderId },
    });
    return { chargeId: intent.id };
  }
}
