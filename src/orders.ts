import { Router } from "express";
import { db } from "./db";
import { broadcast, stream, endStream } from "./sse";
import type { User, Product, Order, Status } from "./types";

export const ordersRouter = Router();

const statuses: Status[] = ["preparing", "shipped", "delivered", "cancelled"];

const nextStatus: Partial<Record<Status, Status>> = {
  preparing: "shipped",
  shipped: "delivered",
};

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isStatus(value: unknown): value is Status {
  return statuses.includes(value as Status);
}

function isDone(status: Status) {
  return status === "delivered" || status === "cancelled";
}

const DELIVERY_DELAY = 20000;

// auto deliver after 20s
function scheduleDelivery(id: number) {
  setTimeout(async () => {
    const orders = await db.getObject<Order[]>("/orders");
    const order = orders.find((o) => o.id === id);
    if (!order || order.status !== "shipped") return;

    order.status = "delivered";
    await db.push("/orders", orders);
    broadcast("order-updated", order, order.id);
    endStream(order.id);
    console.log(`order ${id} delivered`);
  }, DELIVERY_DELAY);
}

// fix timers are lost on restart so restart them for shipped orders
export async function resumeDeliveries() {
  const orders = await db.getObject<Order[]>("/orders");
  for (const o of orders) {
    if (o.status === "shipped") scheduleDelivery(o.id);
  }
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

ordersRouter.get("/:id/stream", async (req, res) => {
  const id = Number(req.params.id);
  const orders = await db.getObject<Order[]>("/orders");
  const order = orders.find((o) => o.id === id);

  if (!order) {
    res.status(404).json({ error: "order not found" });
    return;
  }
  if (isDone(order.status)) {
    res.status(204).end();
    return;
  }
  stream(req, res);
});

ordersRouter.post("/", async (req, res) => {
  const body: Record<string, unknown> = req.body ?? {};
  const { userId, productId, quantity } = body;

  if (
    !isPositiveInt(userId) ||
    !isPositiveInt(productId) ||
    !isPositiveInt(quantity)
  ) {
    res.status(400).json({
      error: "userId, productId and quantity must be positive integers",
    });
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
  broadcast("stock-updated", product);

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
  broadcast("order-created", order, order.id);

  res.status(201).json(order);
});

ordersRouter.patch("/:id/status", async (req, res) => {
  const body: Record<string, unknown> = req.body ?? {};
  const { status } = body;

  if (!isStatus(status)) {
    res
      .status(400)
      .json({ error: "status must be one of: " + statuses.join(", ") });
    return;
  }

  const id = Number(req.params.id);
  const orders = await db.getObject<Order[]>("/orders");
  const order = orders.find((o) => o.id === id);

  if (!order) {
    res.status(404).json({ error: "order not found" });
    return;
  }

  // cancel only if still preparing
  const cancel = status === "cancelled" && order.status === "preparing";

  if (nextStatus[order.status] !== status && !cancel) {
    res
      .status(409)
      .json({ error: `can't go from ${order.status} to ${status}` });
    return;
  }

  if (cancel) {
    // give stock back
    const products = await db.getObject<Product[]>("/products");
    const product = products.find((p) => p.id === order.productId);
    if (product) {
      product.stock += order.quantity;
      await db.push("/products", products);
      broadcast("stock-updated", product);
    }
  }

  order.status = status;
  await db.push("/orders", orders);
  broadcast(cancel ? "order-cancelled" : "order-updated", order, order.id);
  if (isDone(order.status)) endStream(order.id);

  if (status === "shipped") scheduleDelivery(order.id);

  res.json(order);
});
