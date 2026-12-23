const path = require("node:path");
process.chdir(__dirname);
if (Number(process.versions.node.split(".")[0]) < 24)
  throw new Error("Install Node.js 24 or newer.");
Object.assign(process.env, {
  NODE_ENV: "development",
  DEMO: "true",
  SMTP_URL: "",
  HOST: "127.0.0.1",
  DATA_DIR: "./demo-data",
  PORT: "5000",
  ADMIN_URL: "http://localhost:5173",
  PUBLIC_URL: "http://localhost:5174",
});
require("./local-bundle.cjs");
