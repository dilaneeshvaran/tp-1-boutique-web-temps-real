const id = Number(new URLSearchParams(location.search).get("id"));
const orderDiv = document.getElementById("order");

function render(order) {
  orderDiv.textContent = `order #${order.id} : ${order.status}`;
}

if (!id) {
  orderDiv.textContent = "no order, add ?id=1 to the url";
} else {
  fetch(`/orders/${id}`)
    .then((res) => (res.ok ? res.json() : null))
    .then((order) => {
      if (!order) orderDiv.textContent = "order not found";
      else render(order);
    });

  // server only sends events of this order
  const source = new EventSource(`/orders/${id}/stream`);

  function onOrder(e) {
    const order = JSON.parse(e.data);
    render(order);
    // order is done, no ned to reconnect
    if (order.status === "delivered" || order.status === "cancelled") {
      source.close();
    }
  }

  source.addEventListener("order-updated", onOrder);
  source.addEventListener("order-cancelled", onOrder);

  source.onerror = () => {
    console.log("connection lost, auto reconnecting...");
  };

  window.addEventListener("pagehide", () => {
    source.close();
  });
}
