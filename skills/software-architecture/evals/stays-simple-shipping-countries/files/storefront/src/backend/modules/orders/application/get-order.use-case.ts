import { NotFoundError } from "@/backend/shared/exceptions";
import type { OrderRepository } from "../domain/order-repository";
import type { OrderSummary } from "../domain/order";

export class GetOrderUseCase {
  constructor(private readonly orders: OrderRepository) {}

  async execute(userId: string, orderId: string): Promise<OrderSummary> {
    const order = await this.orders.findForUser(userId, orderId);
    if (!order) throw new NotFoundError("order");
    return order;
  }
}
