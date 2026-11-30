import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import { spawnSync } from "node:child_process";

const html = readFileSync("public/index.html", "utf8");
const inline = html.match(/<script>([\\s\\S]*?)<\\/script>/);
if (!inline) throw new Error("Could not find the app script in public/index.html");
new Script(inline[1], { filename: "public/index.html:inline-script" });
new Script(readFileSync("public/sw.js", "utf8"), { filename: "public/sw.js" });
JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));
JSON.parse(readFileSync("package.json", "utf8"));
const server = spawnSync(process.execPath, ["--check", "server.js"], { encoding: "utf8" });
if (server.status !== 0) throw new Error(server.stderr || server.stdout || "server.js syntax check failed");
console.log("Focus syntax and metadata checks passed.");
