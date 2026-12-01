import express from "express";
import { initDb } from "./db";
import { stream } from "./sse";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

app.get("/stream", stream);

initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`server running on http://localhost:${PORT}`);
  });
});
