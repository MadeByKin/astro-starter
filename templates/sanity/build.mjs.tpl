import { execFileSync } from "node:child_process";
import { readFile, writeFile, mkdir, cp, unlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = new URL("../", import.meta.url);
const file = (name) => new URL(name, root);
const run = (...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd: fileURLToPath(root),
    stdio: "inherit",
  });
run("run", "build");
const frame = file("dist/lumos-preview/index.html");
const html = (await readFile(frame, "utf8")).replace(
  /<script\b[^>]*>[\s\S]*?<\/script>/gi,
  "",
);
if (!html.includes("data-preview-end") || !html.includes("noindex"))
  throw Error("Invalid preview frame");
await mkdir(file("studio/static/"), { recursive: true });
await writeFile(file("studio/static/lumos-preview.html"), html);
await unlink(frame);
run("--prefix", "studio", "run", "build");
await cp(file("studio/dist/"), file("dist/studio/"), { recursive: true });
