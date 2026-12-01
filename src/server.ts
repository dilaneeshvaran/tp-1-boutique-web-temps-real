import express from "express";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

app.get("/", (_req, res) => {
  res.send("boutique ok");
});

app.listen(PORT, () => {
  console.log(`server running on http://localhost:${PORT}`);
});
