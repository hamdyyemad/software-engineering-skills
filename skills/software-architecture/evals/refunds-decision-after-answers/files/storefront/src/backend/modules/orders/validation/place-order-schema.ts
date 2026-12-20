import { z } from "zod";

export const placeOrderSchema = z.object({
  email: z.string().email(),
  paymentToken: z.string().min(1),
  lines: z.array(z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(20) })).min(1),
  shipTo: z.object({
    name: z.string().min(1),
    line1: z.string().min(1),
    city: z.string().min(1),
    country: z.string().length(2),
  }),
});

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
