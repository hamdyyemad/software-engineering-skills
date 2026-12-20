import { selectInvoices, type InvoiceRow } from "../infrastructure/invoice-repository";

export function listInvoices(options: { limit: number }): Promise<InvoiceRow[]> {
  return selectInvoices(options.limit);
}
