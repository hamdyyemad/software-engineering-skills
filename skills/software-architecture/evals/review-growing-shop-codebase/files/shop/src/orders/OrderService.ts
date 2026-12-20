import { PrismaClient } from "@prisma/client";
import Stripe from "stripe";
import { PaymentRepo } from "../payments/internal/PaymentRepo";
import { Order } from "./Order";

const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_KEY!);

export class OrderService {
  async pay(orderId: string, cardToken: string) {
    const row = await prisma.order.findUnique({ where: { id: orderId } });
    const order = Object.assign(new Order(), row);

    let discount = 0;
    if (order.customerTier === "GOLD") discount = 0.1;
    if (order.customerTier === "PLATINUM") discount = 0.2;
    if (order.couponCode === "SUMMER") discount += 0.15;
    if (discount > 0.5) discount = 0.5;
    const amount = order.total * (1 - discount);

    await stripe.charges.create({ amount: Math.round(amount * 100), currency: "usd", source: cardToken });
    order.status = "PAID";
    await prisma.order.update({ where: { id: orderId }, data: { status: order.status } });

    // payments module internals, used directly
    await new PaymentRepo().insert({ orderId, amount });
    await prisma.$executeRaw`UPDATE payments_ledger SET balance = balance + ${amount}`;

    console.log("order paid", orderId);
    return { ok: true, amount };
  }
}
