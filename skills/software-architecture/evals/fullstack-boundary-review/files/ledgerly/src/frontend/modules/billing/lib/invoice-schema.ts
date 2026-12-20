import { z } from "zod";

export const invoiceSchema = z.object({
  customerId: z.string().uuid(),
  currency: z.enum(["USD", "EUR", "EGP"]),
  lines: z
    .array(z.object({ description: z.string().min(1), quantity: z.number().int().min(1), unitPriceCents: z.number().int().min(0) }))
    .min(1),
});

export type InvoiceInput = z.infer<typeof invoiceSchema>;
