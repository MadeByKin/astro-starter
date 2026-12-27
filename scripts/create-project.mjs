import { scaffoldSanity } from "./scaffold-sanity.mjs";
import {
  cp,
  mkdir,
  readdir,
  symlink,
  readFile,
  writeFile,
  access,
  rm,
  realpath,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomInt } from "node:crypto";

const source = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const [destination, ...options] = process.argv.slice(2);
function option(name) {
  const matches = options.filter((arg) => arg.startsWith("--" + name + "="));
  if (matches.length > 1) throw new Error("Duplicate option: " + name);
  return matches[0]?.slice(name.length + 3);
}
const cms = option("cms") ?? "local";
const project = option("sanity-project");
const dataset = option("sanity-dataset");
if (cms === "sanity") {
  if (
    !project ||
    !/^[a-z0-9]{1,64}$/.test(project) ||
    !dataset ||
    !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(dataset)
  )
    throw new Error(
      "Specify --sanity-project=<id> and --sanity-dataset=<name> explicitly.",
    );
} else if (cms !== "local" || project !== undefined || dataset !== undefined) {
  throw new Error(
    "Choose --cms=local or --cms=sanity with an explicit project and dataset.",
  );
}
const installed = JSON.parse(
  await readFile(path.join(source, "package.json"), "utf8"),
).dependencies;
const native =
  options.includes("--motion=native") ||
  (!installed.gsap && !options.includes("--motion=gsap"));
const kugiri = options.includes("--kugiri");
if (
  options.filter((arg) => arg.startsWith("--motion=")).length > 1 ||
  !destination ||
  options.some(
    (arg) =>
      !/^--(cms|sanity-project|sanity-dataset)=/.test(arg) &&
      !arg.startsWith("--name=") &&
      !arg.startsWith("--site=") &&
      !["--motion=gsap", "--motion=native", "--kugiri"].includes(arg),
  )
) {
  console.error(
    "Usage: npm run new -- /path/to/client-site --name=client-site --site=https://client.example [--motion=gsap|native] [--kugiri] [--cms=sanity --sanity-project=id --sanity-dataset=name]",
  );
  process.exit(1);
}
const target = path.resolve(destination);
if (target === source || target.startsWith(source + path.sep))
  throw new Error("Choose a destination outside the starter");
try {
  await access(target);
  throw new Error("Destination already exists; nothing was changed");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const name =
  options.find((arg) => arg.startsWith("--name="))?.slice(7) ??
  path.basename(target);
if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(name) || name.length > 63)
  throw new Error(
    "Use a lowercase project name of at most 63 characters with letters, digits and hyphens; start and end with a letter or digit",
  );
const site =
  options.find((arg) => arg.startsWith("--site="))?.slice(7) ??
  "https://example.com";
const url = new URL(site);
if (
  url.protocol !== "https:" ||
  url.username ||
  url.password ||
  url.pathname !== "/" ||
  url.search ||
  url.hash
)
  throw new Error(
    "Site must be a public HTTPS origin without credentials, path, query or hash",
  );
const skillsDirectory = ".agents/skills";
const mirrorsDirectory = ".claude/skills";
const skillNames = (
  await readdir(path.join(source, skillsDirectory), { withFileTypes: true })
)
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const extraMirrors = (
  await readdir(path.join(source, mirrorsDirectory))
).filter((name) => !skillNames.includes(name));
const entries = [
  skillsDirectory,
  ...extraMirrors.map((name) => path.join(mirrorsDirectory, name)),
  ".gitignore",
  ".prettierignore",
  ".prettierrc",
  ".stylelintrc.json",
  "eslint.config.mjs",
  "eslint.lumos.mjs",
  "eslint.stacki.json",
  "eslint.stacki.mjs",
  "lighthouserc.cjs",
  "lighthouserc.stacki.json",
  "stylelint.lumos.mjs",
  "stylelint.stacki.json",
  ".stacki/component-canvas.json",
  ".stacki/components.json",
  ".stacki/styles.json",
  ".stacki/variables.json",
  "AGENTS.md",
  "CLAUDE.md",
  "LUMOS.md",
  "LICENSE",
  "README.md",
  "astro.config.mjs",
  "redirects.json",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "wrangler.jsonc",
  ".env.example",
  ".dev.vars.example",
  "worker",
  "src",
  "public",
  "docs",
  "scripts",
  "tests",
];
const canonicalSource = await realpath(source);
// Check the nearest existing parent before creating missing directories.
let ancestor = path.dirname(target);
let resolvedAncestor;
while (!resolvedAncestor) {
  try {
    resolvedAncestor = await realpath(ancestor);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    ancestor = path.dirname(ancestor);
  }
}
if (
  resolvedAncestor === canonicalSource ||
  resolvedAncestor.startsWith(canonicalSource + path.sep)
) {
  throw new Error(
    "Choose a destination outside the starter, including through symlinks",
  );
}
await mkdir(path.dirname(target), { recursive: true });
await mkdir(target); // Exclusive: a concurrent creator cannot be overwritten.
try {
  for (const entry of entries) {
    await cp(path.join(source, entry), path.join(target, entry), {
      recursive: true,
      verbatimSymlinks: true,
      filter: (file) => {
        const basename = path.basename(file);
        if (basename === ".env.example" || basename === ".dev.vars.example")
          return true;
        if (basename.startsWith(".env") || basename.startsWith(".dev.vars"))
          return false;
        return ![
          ".DS_Store",
          "node_modules",
          ".git",
          ".stacki",
          ".wrangler",
        ].includes(basename);
      },
    });
  }
  if (cms === "sanity") await scaffoldSanity(target, project, dataset);
  // Build the Claude mirrors from the canonical skills even on Git checkouts
  // where Windows materializes a directory symlink as a plain text file.
  const skills = path.join(target, skillsDirectory);
  const mirrors = path.join(target, mirrorsDirectory);
  await mkdir(mirrors, { recursive: true });
  for (const name of skillNames) {
    const skill = path.join(skills, name);
    const mirror = path.join(mirrors, name);
    try {
      await symlink(path.relative(mirrors, skill), mirror, "dir");
    } catch (error) {
      if (!["EPERM", "EACCES", "ENOTSUP", "ENOSYS"].includes(error.code))
        throw error;
      await cp(skill, mirror, { recursive: true });
    }
  }
  const pkg = JSON.parse(
    await readFile(path.join(target, "package.json"), "utf8"),
  );
  pkg.name = name;
  if (cms === "sanity") {
    pkg.scripts["build:site"] = "node scripts/build-site.mjs";
    pkg.scripts["build:cloudflare"] =
      "npm --prefix studio ci --no-audit --no-fund && npm run build:site";
    pkg.scripts.deploy = "npm run build:site && wrangler deploy";
  }
  const motion = path.join(target, "src/lib/motion");
  if (native) await rm(path.join(motion, "gsap.ts"), { force: true });
  if (!kugiri) await rm(path.join(motion, "text.ts"), { force: true });

  if (
    (!native && !pkg.dependencies.gsap) ||
    (kugiri && !pkg.dependencies.kugiri)
  )
    throw new Error(
      "Generate this configuration from the full starter checkout.",
    );
  const enginePath = path.join(motion, "engine.ts");
  let entry = await readFile(enginePath, "utf8");
  if (native) entry = entry.replace('from "./gsap"', 'from "./native"');
  if (!kugiri)
    entry = entry.replace(
      /\(\) =>\s*import\("\.\/text"\)/,
      "async () => undefined",
    );
  await writeFile(enginePath, entry);
  const omitted = [...(native ? ["gsap"] : []), ...(!kugiri ? ["kugiri"] : [])];
  for (const dep of omitted) delete pkg.dependencies[dep];
  await writeFile(
    path.join(target, "package.json"),
    JSON.stringify(pkg, null, 2) + "\n",
  );
  const lock = JSON.parse(
    await readFile(path.join(target, "package-lock.json"), "utf8"),
  );
  // Both optional packages are leaves in the lockfile.
  for (const dep of omitted) {
    delete lock.packages[""].dependencies[dep];
    delete lock.packages["node_modules/" + dep];
  }
  lock.name = name;
  lock.packages[""].name = name;
  await writeFile(
    path.join(target, "package-lock.json"),
    JSON.stringify(lock, null, 2) + "\n",
  );
  const workerFile = path.join(target, "wrangler.jsonc");
  await writeFile(
    workerFile,
    (await readFile(workerFile, "utf8"))
      .replace(/("name"\s*:\s*)"[^"]+"/, `$1${JSON.stringify(name)}`)
      .replace(
        /("CONTACT_ORIGIN"\s*:\s*)"[^"]+"/,
        `$1${JSON.stringify(url.origin)}`,
      )
      .replace(
        /("namespace_id"\s*:\s*)"[^"]+"/,
        `$1"${randomInt(1000, 2 ** 31)}"`,
      ),
  );
  const constants = path.join(target, "src/consts.ts");
  await writeFile(
    constants,
    (await readFile(constants, "utf8")).replace(
      /export const SITE_URL = "[^"]*";/,
      () => `export const SITE_URL = ${JSON.stringify(url.origin)};`,
    ),
  );
} catch (error) {
  // Only this script's newly created destination is removed on an incomplete copy.
  await rm(target, { recursive: true, force: true });
  throw error;
}
console.log(
  `Created ${target}\nNext: cd ${JSON.stringify(target)}\nRun npm ci, then npm run dev.\nCloudflare Worker: ${name}. ${cms === "sanity" ? "See docs/sanity.md for Workers Builds and Studio hosting." : "Follow docs/cloudflare.md to add the Worker and publish through Stacki; GitHub and terminal deployment are alternatives."}\nSet SITE_NAME and replace demo content before launch.`,
);
if (cms === "sanity") {
  console.log(
    "Sanity: run npm --prefix studio install, then npm --prefix studio run check. Commit studio/package-lock.json and run npm run build:site. Leave Stacki Hosting off when using Workers Builds.",
  );
}
