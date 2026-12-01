# live order trackerz

we provide live order tracking for online shop, with sse coded by pure hand

git repo : https://github.com/dilaneeshvaran/tp-1-boutique-web-temps-real

## launch

with docker :

```bash
docker compose up --build -d
```

app runs on http://localhost:3000

### dev mode (without docker)

```bash
git clone https://github.com/dilaneeshvaran/tp-1-boutique-web-temps-real.git .
npm install
npm run dev
```

the json db is created in data/db.json with seed data.

## tracking page

open http://localhost:3000/?id=1 to follow order 1, the status updates live (auto delivery too)

## API documentation

### GET /users

returns all users.

### GET /products

returns all products with their stock.

### GET /orders

returns all orders (cancelled ones too)

### GET /orders/:id

returns one order

- 200 : the order
- 404 : order not found

### POST /orders

creates an order, status starts at "preparing". the product stock goes down by "quantity"

- 201 : order created, returns the order
- 400 : a field is missing or is not positive int
- 404 : user or product not found
- 409 : not enough stock

### PATCH /orders/:id/status

moves order to next status, one step at a time : "preparing" -> "shipped" -> "delivered", no going back

20s after "shipped", the server puts the order in "delivered" by itself

also used to cancel : "cancelled" only works if order is still "preparing", stock goes back to the product. cancelled orders are kept

- 200 : status updated, returns the order
- 400 : status is missing or not valid
- 404 : order not found
- 409 : not the next status (skip or going back) or cant cancel cause already shipped/delivered

### GET /orders/:id/stream

sse stream of one order, used by tracking page, server only sends the events of this order (order-updated, order-cancelled), the sort is done server side

when order gets "delivered" or "cancelled" the server closes the stream, and the page closes its EventSource so no reconnect

- 200 : stream opened
- 204 : order already delivered or cancelled, nothing to stream (browser stops reconnecting)
- 404 : order not found

### GET /stream

sse stream, stays open and the server pushes events on it

both streams start with "retry: 5000", so the browser waits 5s before each reconnect

every 15s the server sends ": ping" comment line, so a proxy that cuts idle connections after 30s keep it open

events :

- order-created : new order
- order-updated : status changed (shipped, delivered, auto delivery too)
- order-cancelled : order cancelled
- stock-updated : stock of a product changed (order created or cancelled)

By Dilan EESHVARAN 5IWB
