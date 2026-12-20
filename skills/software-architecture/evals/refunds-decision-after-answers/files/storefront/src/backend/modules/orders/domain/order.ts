export type OrderStatus = "pending" | "paid" | "shipped" | "cancelled";

export interface OrderLine {
  productId: string;
  quantity: number;
  unitPriceCents: number;
}

export interface ShippingAddress {
  name: string;
  line1: string;
  city: string;
  country: string; // ISO 3166-1 alpha-2
}

export interface OrderSummary {
  id: string;
  userId: string;
  status: OrderStatus;
  lines: OrderLine[];
  totalCents: number;
  chargeId: string | null;
  shipTo: ShippingAddress;
  createdAt: string;
}

export function orderTotalCents(lines: OrderLine[]): number {
  return lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
}
