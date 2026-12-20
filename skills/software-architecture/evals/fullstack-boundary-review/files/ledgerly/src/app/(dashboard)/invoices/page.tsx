import { listInvoices } from "@/backend/modules/billing/application/list-invoices";
import { InvoiceTable } from "@/frontend/modules/billing/components/invoice-table";

export default async function InvoicesPage() {
  const invoices = await listInvoices({ limit: 50 });
  return <InvoiceTable invoices={invoices} />;
}
