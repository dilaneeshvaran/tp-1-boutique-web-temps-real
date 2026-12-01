import express from "express";
import { initDb } from "./db";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`server running on http://localhost:${PORT}`);
  });
});
