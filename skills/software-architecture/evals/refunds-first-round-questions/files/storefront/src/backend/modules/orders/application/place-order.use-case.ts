import { ValidationError } from "@/backend/shared/exceptions";
import type { PlaceOrderInput } from "../validation/place-order-schema";
import { orderTotalCents, type OrderSummary } from "../domain/order";
import type { OrderRepository } from "../domain/order-repository";
import type { PaymentGateway } from "../domain/payment-gateway";
import type { PriceList } from "../domain/price-list";
import type { OrderMailer } from "../domain/order-mailer";

export class PlaceOrderUseCase {
  constructor(
    private readonly orders: OrderRepository,
    private readonly prices: PriceList,
    private readonly payments: PaymentGateway,
    private readonly mailer: OrderMailer,
  ) {}

  async execute(userId: string, input: PlaceOrderInput): Promise<OrderSummary> {
    const prices = await this.prices.pricesFor(input.lines.map((l) => l.productId));
    const lines = input.lines.map((l) => {
      const unitPriceCents = prices[l.productId];
      if (unitPriceCents === undefined) throw new ValidationError(`Unknown product ${l.productId}`);
      return { ...l, unitPriceCents };
    });
    const totalCents = orderTotalCents(lines);
    const order = await this.orders.create({ userId, lines, totalCents, shipTo: input.shipTo, status: "pending" });
    const charge = await this.payments.charge({ amountCents: totalCents, token: input.paymentToken, orderId: order.id });
    const paid = await this.orders.markPaid(order.id, charge.chargeId);
    await this.mailer.orderConfirmed(input.email, order.id);
    return paid;
  }
}
