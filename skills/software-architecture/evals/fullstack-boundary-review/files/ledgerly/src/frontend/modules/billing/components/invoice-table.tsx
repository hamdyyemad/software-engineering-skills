"use client";

import type { InvoiceRow } from "@/backend/modules/billing/infrastructure/invoice-repository";
import { formatMoney } from "../lib/format-money";

export function InvoiceTable({ invoices }: { invoices: InvoiceRow[] }) {
  return (
    <table>
      <tbody>
        {invoices.map((inv) => (
          <tr key={inv.id}>
            <td>{inv.customerId}</td>
            <td>{formatMoney(inv.totalCents, inv.currency)}</td>
            <td>{new Date(inv.createdAt).toLocaleDateString()}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
