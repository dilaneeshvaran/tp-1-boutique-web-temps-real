import type { Request, Response } from "express";

// orderId set = tracking page of one order, no orderId = gets everything
type Client = { res: Response; orderId?: number };

const clients = new Set<Client>();

const HEARTBEAT_DELAY = 15000;

export function stream(req: Request, res: Response) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();

  res.write("retry: 5000\n\n");

  const orderId = req.params.id ? Number(req.params.id) : undefined;
  const client: Client = { res, orderId };

  clients.add(client);
  console.log("client connected, total:", clients.size);

  const heartbeat = setInterval(() => res.write(": ping\n\n"), HEARTBEAT_DELAY);

  res.on("close", () => {
    clearInterval(heartbeat);
    clients.delete(client);
    console.log("client left, total:", clients.size);
  });
}

let id = 0;
export function broadcast(event: string, data: unknown, orderId?: number) {
  const msg = `id: ${++id}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of clients) {
    // sort here
    if (client.orderId && client.orderId !== orderId) continue;
    client.res.write(msg);
  }
}

export function endStream(orderId: number) {
  for (const client of clients) {
    if (client.orderId === orderId) client.res.end();
  }
}
