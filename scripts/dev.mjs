import { createServer } from "vite";

const server = await createServer({
  configFile: "./vite.config.mjs"
});

await server.listen();
const info = server.config.server;
console.log("Vite dev server running at http://127.0.0.1:5173");

process.on("SIGINT", async () => {
  await server.close();
  process.exit(0);
});
process.on("SIGTERM", async () => {
  await server.close();
  process.exit(0);
});
