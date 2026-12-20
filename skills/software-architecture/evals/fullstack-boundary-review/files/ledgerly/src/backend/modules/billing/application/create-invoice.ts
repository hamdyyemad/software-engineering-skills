import type { InvoiceInput } from "@/frontend/modules/billing/lib/invoice-schema";
import { insertInvoice, type InvoiceRow } from "../infrastructure/invoice-repository";

export async function createInvoice(input: InvoiceInput): Promise<InvoiceRow> {
  const totalCents = input.lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
  return insertInvoice({ customerId: input.customerId, currency: input.currency, lines: input.lines, totalCents });
}
