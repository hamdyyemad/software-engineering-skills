import { query, queryOne } from "@/backend/shared/database";
import type { OrderRepository, NewOrder } from "../domain/order-repository";
import type { OrderSummary } from "../domain/order";

const SELECT = `SELECT id, user_id AS "userId", status, lines, total_cents AS "totalCents",
  charge_id AS "chargeId", ship_to AS "shipTo", created_at AS "createdAt" FROM orders`;

export class PgOrderRepository implements OrderRepository {
  async create(o: NewOrder): Promise<OrderSummary> {
    return queryOne<OrderSummary>(
      `INSERT INTO orders (user_id, lines, total_cents, ship_to, status) VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id AS "userId", status, lines, total_cents AS "totalCents",
       charge_id AS "chargeId", ship_to AS "shipTo", created_at AS "createdAt"`,
      [o.userId, JSON.stringify(o.lines), o.totalCents, JSON.stringify(o.shipTo), o.status],
    );
  }

  async markPaid(orderId: string, chargeId: string): Promise<OrderSummary> {
    await query(`UPDATE orders SET status = 'paid', charge_id = $2 WHERE id = $1`, [orderId, chargeId]);
    return queryOne<OrderSummary>(`${SELECT} WHERE id = $1`, [orderId]);
  }

  async findForUser(userId: string, orderId: string): Promise<OrderSummary | null> {
    return queryOne<OrderSummary | null>(`${SELECT} WHERE id = $1 AND user_id = $2`, [orderId, userId]);
  }
}
