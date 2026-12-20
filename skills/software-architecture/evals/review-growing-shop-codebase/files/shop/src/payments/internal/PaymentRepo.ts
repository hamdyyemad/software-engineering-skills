import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export class PaymentRepo {
  async insert(p: { orderId: string; amount: number }) {
    return prisma.payment.create({ data: { orderId: p.orderId, amount: p.amount } });
  }
}
