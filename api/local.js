import "./server.js";
import express from "express";
import { resolve } from "node:path";
for (const [root, port] of [
  ["admin", 5173],
  ["public-site", 5174],
]) {
  const site = express();
  site.use(express.static(resolve(root, "dist")));
  site.listen(port, "127.0.0.1", () =>
    console.log(root + "   http://localhost:" + port),
  );
}
