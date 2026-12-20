import { NextResponse } from "next/server";
import { createInvoice } from "@/backend/modules/billing/application/create-invoice";
import { invoiceSchema } from "@/frontend/modules/billing/lib/invoice-schema";
import { formatMoney } from "@/frontend/modules/billing/lib/format-money";

export async function POST(request: Request) {
  const parsed = invoiceSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const invoice = await createInvoice(parsed.data);
  return NextResponse.json({ ...invoice, totalLabel: formatMoney(invoice.totalCents, invoice.currency) }, { status: 201 });
}
