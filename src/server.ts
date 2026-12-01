import express from "express";
import { db, initDb } from "./db";
import { stream } from "./sse";
import { ordersRouter, resumeDeliveries } from "./orders";
import type { User, Product } from "./types";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

app.get("/stream", stream);

app.get("/users", async (_req, res) => {
  const users = await db.getObject<User[]>("/users");
  res.json(users);
});

app.get("/products", async (_req, res) => {
  const products = await db.getObject<Product[]>("/products");
  res.json(products);
});

app.use("/orders", ordersRouter);

initDb().then(async () => {
  await resumeDeliveries();
  app.listen(PORT, () => {
    console.log(`server running on http://localhost:${PORT}`);
  });
});
