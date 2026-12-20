import { sql } from "@vercel/postgres";

export interface InvoiceRow {
  id: string;
  customerId: string;
  currency: "USD" | "EUR" | "EGP";
  lines: { description: string; quantity: number; unitPriceCents: number }[];
  totalCents: number;
  createdAt: string;
}

export async function insertInvoice(invoice: Omit<InvoiceRow, "id" | "createdAt">): Promise<InvoiceRow> {
  const { rows } = await sql<InvoiceRow>`
    INSERT INTO invoices (customer_id, currency, lines, total_cents)
    VALUES (${invoice.customerId}, ${invoice.currency}, ${JSON.stringify(invoice.lines)}, ${invoice.totalCents})
    RETURNING id, customer_id AS "customerId", currency, lines, total_cents AS "totalCents", created_at AS "createdAt"`;
  return rows[0];
}

export async function selectInvoices(limit: number): Promise<InvoiceRow[]> {
  const { rows } = await sql<InvoiceRow>`
    SELECT id, customer_id AS "customerId", currency, lines, total_cents AS "totalCents", created_at AS "createdAt"
    FROM invoices ORDER BY created_at DESC LIMIT ${limit}`;
  return rows;
}
