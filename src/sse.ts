import type { Request, Response } from "express";

const clients = new Set<Response>();

export function stream(_req: Request, res: Response) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();

  clients.add(res);
  console.log("client connected, total:", clients.size);

  res.on("close", () => {
    clients.delete(res);
    console.log("client left, total:", clients.size);
  });
}

let id = 0;
export function broadcast(event: string, data: unknown) {
  const msg = `id: ${++id}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(msg);
}
