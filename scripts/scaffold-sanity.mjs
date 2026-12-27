import { mkdir, readFile, writeFile, appendFile } from "node:fs/promises";
import path from "node:path";

export async function scaffoldSanity(target, project, dataset) {
  const output = (file) => path.join(target, file);
  await mkdir(output("src/components/content"), { recursive: true });
  await mkdir(output("studio"), { recursive: true });
  await mkdir(output("src/pages/projects"), { recursive: true });
  for (const [template, file] of Object.entries({
    "cli.js": "studio/sanity.cli.js",
    "preview.jsx": "studio/ProjectPreview.jsx",
    "preview.js": "studio/renderProject.js",
    "frame.astro": "src/pages/lumos-preview.astro",
    "worker.mjs": "worker/index.mjs",
    "build.mjs": "scripts/build-site.mjs",
    "test.mjs": "tests/draft-preview.mjs",
    "section.astro": "src/components/content/ProjectSection.astro",
    "studio.js": "studio/sanity.config.js",
    "package.json": "studio/package.json",
    "collection.ts": "src/content.config.ts",
    "index.astro": "src/pages/projects/index.astro",
    "detail.astro": "src/pages/projects/[slug].astro",
  })) {
    const source = await readFile(
      new URL("../templates/sanity/" + template + ".tpl", import.meta.url),
      "utf8",
    );
    await writeFile(
      output(file),
      source
        .replaceAll("__PROJECT__", project)
        .replaceAll("__DATASET__", dataset),
    );
  }
  const worker = output("wrangler.jsonc");
  const original = await readFile(worker, "utf8");
  const updated = original.replace(
    '["/api/contact"]',
    '["/api/contact", "/studio/*"]',
  );
  if (updated === original)
    throw new Error("Review Studio Worker routing before scaffolding");
  await writeFile(worker, updated);
  const ignore = output(".gitignore");
  await writeFile(
    ignore,
    (await readFile(ignore, "utf8")).replace(
      /^studio\/$/m,
      "studio/dist/\nstudio/.sanity/\nstudio/static/lumos-preview.html",
    ),
  );
  await appendFile(
    output(".env.example"),
    "\n# Optional server-only viewer token for a private dataset\nSANITY_VIEW_TOKEN=\n",
  );
}
