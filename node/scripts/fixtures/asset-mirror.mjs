import { once } from "node:events";
import { createServer } from "node:http";

/** Run the packaged SDK against a real loopback mirror for the duration of a test. */
export async function assetMirror(t, handler) {
  const server = createServer(handler);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  return `http://127.0.0.1:${server.address().port}`;
}
