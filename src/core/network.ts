import { createServer } from "net";

export async function findFreePort(start: number = 8080, end: number = 9000): Promise<number> {
  for (let port = start; port <= end; port++) {
    if (await isPortFree(port)) return port;
  }
  throw new Error("no free port found");
}

export function isPortFree(port: number, host = "127.0.0.1"): Promise<boolean> {
  return new Promise((resolve) => {
    const srv = createServer();
    srv.once("error", () => resolve(false));
    srv.once("listening", () => srv.close(() => resolve(true)));
    srv.listen(port, host);
  });
}

export async function findDynamicOffset(basePort: number): Promise<number> {
  let offset = 0;
  while (offset < 1000) {
    const port = basePort + offset;
    if (await isPortFree(port)) return offset;
    offset += 10;
  }
  return 0;
}

export async function getOffset(basePort: number): Promise<number> {
  return findDynamicOffset(basePort);
}
