import type { OrderSummary, OrderLine, ShippingAddress, OrderStatus } from "./order";

export interface NewOrder {
  userId: string;
  lines: OrderLine[];
  totalCents: number;
  shipTo: ShippingAddress;
  status: OrderStatus;
}

export interface OrderRepository {
  create(order: NewOrder): Promise<OrderSummary>;
  markPaid(orderId: string, chargeId: string): Promise<OrderSummary>;
  findForUser(userId: string, orderId: string): Promise<OrderSummary | null>;
}
