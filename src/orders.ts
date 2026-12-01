import { Router } from "express";
import { db } from "./db";
import type { User, Product, Order } from "./types";

export const ordersRouter = Router();

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

ordersRouter.get("/", async (_req, res) => {
  const orders = await db.getObject<Order[]>("/orders");
  res.json(orders);
});

ordersRouter.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const orders = await db.getObject<Order[]>("/orders");
  const order = orders.find((o) => o.id === id);

  if (!order) {
    res.status(404).json({ error: "order not found" });
    return;
  }
  res.json(order);
});

ordersRouter.post("/", async (req, res) => {
  const body: Record<string, unknown> = req.body ?? {};
  const { userId, productId, quantity } = body;

  if (!isPositiveInt(userId) || !isPositiveInt(productId) || !isPositiveInt(quantity)) {
    res.status(400).json({ error: "userId, productId and quantity must be positive integers" });
    return;
  }

  const users = await db.getObject<User[]>("/users");
  if (!users.find((u) => u.id === userId)) {
    res.status(404).json({ error: "user not found" });
    return;
  }

  const products = await db.getObject<Product[]>("/products");
  const product = products.find((p) => p.id === productId);
  if (!product) {
    res.status(404).json({ error: "product not found" });
    return;
  }

  if (product.stock < quantity) {
    res.status(409).json({ error: "not enough stock" });
    return;
  }

  product.stock -= quantity;
  await db.push("/products", products);

  const orders = await db.getObject<Order[]>("/orders");
  const order: Order = {
    id: orders.length > 0 ? orders[orders.length - 1].id + 1 : 1,
    userId,
    productId,
    quantity,
    status: "preparing",
    createdAt: new Date().toISOString(),
  };
  orders.push(order);
  await db.push("/orders", orders);

  res.status(201).json(order);
});
