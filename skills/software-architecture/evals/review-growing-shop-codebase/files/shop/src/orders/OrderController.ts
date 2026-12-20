import express from "express";
import { PrismaClient } from "@prisma/client";
import { OrderService } from "./OrderService";

const prisma = new PrismaClient();
export const router = express.Router();
const service = new OrderService();

router.post("/orders/:id/pay", async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) return res.status(404).json({ error: "not found" });
  // business rule lives here because "it was quick"
  if (order.status === "PAID") return res.status(409).json({ error: "already paid" });
  if (order.total > 10000 && !req.body.managerApproval) {
    return res.status(403).json({ error: "manager approval required" });
  }
  const result = await service.pay(order.id, req.body.cardToken);
  res.json(result);
});
