import { JsonDB, Config } from "node-json-db";
import type { User, Product, Order } from "./types";

export const db = new JsonDB(new Config("data/db", true, true, "/"));

const users: User[] = [
  { id: 1, name: "Alice Martin", username: "alice", email: "alice@mail.com" },
  { id: 2, name: "Bob Durand", username: "bob", email: "bob@mail.com" },
];

const products: Product[] = [
  { id: 1, name: "Keyboard", stock: 10 },
  { id: 2, name: "Mouse", stock: 5 },
  { id: 3, name: "Headset", stock: 3 },
];

// seed if the db is empty
export async function initDb() {
  if (!(await db.exists("/users"))) await db.push("/users", users);
  if (!(await db.exists("/products"))) await db.push("/products", products);
  if (!(await db.exists("/orders"))) await db.push("/orders", [] as Order[]);
}
