import express from "express";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import { createServer } from "vite";
if (existsSync(".env")) process.loadEnvFile(".env");
const dev = process.argv[2] === "dev";
const child = spawn(process.execPath, ["api/server.js"], { stdio: "inherit" });
for (const sig of ["SIGINT", "SIGTERM", "exit"])
  process.on(sig, () => {
    child.kill();
    if (sig !== "exit") process.exit();
  });
child.on("exit", (c) => process.exit(c || 0));
for (const [root, port] of [
  ["admin", 5173],
  ["public-site", 5174],
]) {
  if (dev) {
    const server = await createServer({
      root,
      server: { port, strictPort: true },
    });
    await server.listen();
  } else {
    if (!existsSync(root + "/dist/index.html"))
      throw Error("Run npm run build first");
    const app = express();
    app.use(express.static(resolve(root, "dist")));
    app.listen(port, "127.0.0.1");
  }
  console.log(root, "http://localhost:" + port);
}
