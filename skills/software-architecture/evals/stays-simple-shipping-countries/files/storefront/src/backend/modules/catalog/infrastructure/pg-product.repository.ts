import { query } from "@/backend/shared/database";

export class PgProductRepository {
  async pricesFor(productIds: string[]): Promise<Record<string, number>> {
    const rows = await query<{ id: string; price_cents: number }>(
      `SELECT id, price_cents FROM products WHERE id = ANY($1) AND active`,
      [productIds],
    );
    return Object.fromEntries(rows.map((r) => [r.id, r.price_cents]));
  }
}
