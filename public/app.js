const source = new EventSource("/stream");

source.addEventListener("order-updated", (e) => {
  console.log("order-updated", JSON.parse(e.data));
});

source.onerror = () => {
  console.log("connection lost, auto reconnecting...");
};

window.addEventListener("pagehide", () => {
  source.close();
});
