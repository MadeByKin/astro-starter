import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  readFile,
  readdir,
  writeFile,
  access,
  rm,
  symlink,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

test("scaffolding copies a clean project and refuses existing or recursive destinations", async () => {
  const folder = await mkdtemp(path.join(os.tmpdir(), "jg-starter-check-"));
  const script = fileURLToPath(
    new URL("../scripts/create-project.mjs", import.meta.url),
  );
  const target = path.join(folder, "client-site");
  const run = (...args) =>
    spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  try {
    const result = run(
      target,
      "--name=client-site",
      "--site=https://client.example",
    );
    assert.equal(result.status, 0, result.stderr);
    const pkg = JSON.parse(
      await readFile(path.join(target, "package.json"), "utf8"),
    );
    const lock = JSON.parse(
      await readFile(path.join(target, "package-lock.json"), "utf8"),
    );
    const component = path.join(target, "scripts/create-component.mjs");
    const create = (name) =>
      spawnSync(process.execPath, [component, name], { encoding: "utf8" });
    assert.equal(create("ProjectCaption").status, 0);
    assert.notEqual(create("ProjectCaption").status, 0);
    assert.notEqual(create("../Escape").status, 0);
    await access(path.join(target, "src/catalogue/ProjectCaption.story.astro"));
    assert.equal(pkg.name, "client-site");
    assert.equal(lock.packages[""].name, pkg.name);
    const worker = await readFile(path.join(target, "wrangler.jsonc"), "utf8");
    assert.match(worker, /"name": "client-site"/);
    assert.match(worker, /"directory": "\.\/dist"/);
    assert.match(worker, /"html_handling": "drop-trailing-slash"/);
    assert.match(worker, /"not_found_handling": "404-page"/);
    assert.match(worker, /"CONTACT_ORIGIN": "https:\/\/client\.example"/);
    assert.match(worker, /"main": "\.\/worker\/index\.mjs"/);
    await access(path.join(target, "worker/contact.mjs"));
    await access(path.join(target, "docs/contact-forms.md"));
    await access(path.join(target, ".env.example"));
    await access(path.join(target, ".dev.vars.example"));
    const sourcePackage = JSON.parse(
      await readFile(new URL("../package.json", import.meta.url), "utf8"),
    );
    assert.equal(pkg.scripts.deploy, sourcePackage.scripts.deploy);
    if (sourcePackage.name === "astro-lumos-starter")
      assert.equal(pkg.scripts.deploy, "npm run build && wrangler deploy");
    assert.ok(pkg.devDependencies.wrangler);
    await access(path.join(target, "docs/cloudflare.md"));
    for (const file of [
      ".stylelintrc.json",
      "eslint.config.mjs",
      "eslint.lumos.mjs",
      "eslint.stacki.json",
      "eslint.stacki.mjs",
      "lighthouserc.cjs",
      "lighthouserc.stacki.json",
      "stylelint.lumos.mjs",
      "stylelint.stacki.json",
    ])
      await access(path.join(target, file));
    const editorFiles = await readdir(path.join(target, ".stacki"));
    assert.deepEqual(editorFiles.sort(), [
      "component-canvas.json",
      "components.json",
      "styles.json",
      "variables.json",
    ]);
    const styles = JSON.parse(
      await readFile(path.join(target, ".stacki/styles.json"), "utf8"),
    );
    assert.deepEqual(styles.lockedStylesheets, [
      "src/styles/patterns.css",
      "src/styles/utilities.css",
    ]);
    assert.equal(styles.newStyleLocations.page.file, "src/styles/global.css");
    const presets = JSON.parse(
      await readFile(path.join(target, ".stacki/components.json"), "utf8"),
    );
    for (const component of Object.keys(presets.components)) {
      await access(path.join(target, component));
    }

    await access(path.join(target, "src/components/media/HlsPlayer.astro"));
    await access(path.join(target, "src/components/media/HlsBackground.astro"));
    await access(path.join(target, "docs/hls-video.md"));
    assert.equal(
      pkg.dependencies["hls.js"],
      lock.packages[""].dependencies["hls.js"],
    );
    assert.match(result.stdout, /docs\/cloudflare\.md/);
    assert.match(
      await readFile(path.join(target, "src/consts.ts"), "utf8"),
      /https:\/\/client\.example/,
    );
    for (const excluded of [
      "node_modules",
      "dist",
      ".git",
      ".stacki/publish.json",
      ".stacki/apps",
      ".stacki/roles.json",
      "studio",
      ".env",
      ".wrangler",
      ".dev.vars",
    ]) {
      await assert.rejects(access(path.join(target, excluded)));
    }
    await access(
      path.join(target, ".claude/skills/astro-lumos-interaction/SKILL.md"),
    );
    assert.match(
      await readFile(path.join(target, "CLAUDE.md"), "utf8"),
      /@AGENTS\.md/,
    );
    await access(
      path.join(target, ".agents/skills/astro-lumos-starter/SKILL.md"),
    );
    await access(
      path.join(target, ".claude/skills/astro-lumos-starter/SKILL.md"),
    );
    await writeFile(path.join(target, "keep.txt"), "preserve me");
    assert.notEqual(run(target).status, 0);
    assert.equal(
      await readFile(path.join(target, "keep.txt"), "utf8"),
      "preserve me",
    );
    const link = path.join(folder, "source-link");
    await symlink(fileURLToPath(new URL("..", import.meta.url)), link, "dir");
    assert.notEqual(run(path.join(link, "recursive-copy")).status, 0);
    const invalidTarget = path.join(folder, "invalid-name");
    assert.notEqual(run(invalidTarget, `--name=${"a".repeat(64)}`).status, 0);
    assert.notEqual(run(invalidTarget, "--name=client-").status, 0);
    await assert.rejects(access(invalidTarget));
    // Seed a disposable source with local settings as on a developer's machine.
    await writeFile(path.join(target, ".claude/settings.local.json"), "{}");
    await writeFile(path.join(target, "src/.env.local"), "SAMPLE=test");
    const second = path.join(folder, "second-client");
    const copied = spawnSync(
      process.execPath,
      [path.join(target, "scripts/create-project.mjs"), second],
      { encoding: "utf8" },
    );
    assert.equal(copied.status, 0, copied.stderr);
    for (const local of [".claude/settings.local.json", "src/.env.local"]) {
      await assert.rejects(access(path.join(second, local)), {
        code: "ENOENT",
      });
    }
    const alias = path.join(folder, "client-link");
    await symlink(target, alias, "dir");
    const nested = spawnSync(process.execPath, [
      path.join(target, "scripts/create-project.mjs"),
      path.join(alias, "missing-parent", "nested-site"),
    ]);
    assert.notEqual(nested.status, 0);
    await assert.rejects(access(path.join(target, "missing-parent")), {
      code: "ENOENT",
    });
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

for (const tool of ["codex", "claude"]) {
  test(`${tool} installer copies the shared skill and preserves existing installs`, async () => {
    const folder = await mkdtemp(
      path.join(os.tmpdir(), "starter-skill-check-"),
    );
    const script = fileURLToPath(
      new URL("../scripts/install-skill.mjs", import.meta.url),
    );
    const source = fileURLToPath(new URL("..", import.meta.url));
    const config = path.join(folder, tool);
    const destination = path.join(config, "skills/astro-lumos-starter");
    const run = (...args) =>
      spawnSync(process.execPath, [script, ...args], {
        encoding: "utf8",
        env: {
          ...process.env,
          CODEX_HOME: path.join(folder, "codex"),
          CLAUDE_CONFIG_DIR: path.join(folder, "claude"),
        },
      });
    try {
      assert.notEqual(run("--tool=unknown").status, 0);
      await assert.rejects(access(config));
      // Keep the no-option Codex entry point covered for existing users.
      const result = tool === "codex" ? run() : run("--tool=claude");
      assert.equal(result.status, 0, result.stderr);
      const installed = await readFile(
        path.join(destination, "SKILL.md"),
        "utf8",
      );
      assert.equal(
        installed,
        await readFile(
          path.join(source, ".agents/skills/astro-lumos-starter/SKILL.md"),
          "utf8",
        ),
      );
      assert.equal(
        JSON.parse(
          await readFile(path.join(destination, "starter.json"), "utf8"),
        ).starter,
        source,
      );
      await access(path.join(destination, "agents/openai.yaml"));
      await writeFile(path.join(destination, "keep.txt"), "preserve me");
      assert.notEqual(run(`--tool=${tool}`).status, 0);
      assert.equal(
        await readFile(path.join(destination, "keep.txt"), "utf8"),
        "preserve me",
      );
      const other = tool === "codex" ? "claude" : "codex";
      await assert.rejects(access(path.join(folder, other)));
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
  });
}

test("motion selection keeps manifest, lockfile and engine imports aligned", async (t) => {
  const folder = await mkdtemp(path.join(os.tmpdir(), "motion-starter-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const script = fileURLToPath(
    new URL("../scripts/create-project.mjs", import.meta.url),
  );
  const original = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  );
  if (!original.dependencies.gsap || !original.dependencies.kugiri)
    return t.skip("Full starter only");
  for (const [name, args] of [
    ["standard", []],
    ["native", ["--motion=native"]],
    ["split", ["--motion=native", "--kugiri"]],
  ]) {
    const dir = path.join(folder, name);
    const result = spawnSync(process.execPath, [script, dir, ...args], {
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
    const lock = JSON.parse(
      await readFile(path.join(dir, "package-lock.json"), "utf8"),
    );
    const pkg = JSON.parse(
      await readFile(path.join(dir, "package.json"), "utf8"),
    );
    assert.deepEqual(pkg.dependencies, lock.packages[""].dependencies);
    for (const [dep, enabled] of [
      ["gsap", name === "standard"],
      ["kugiri", name === "split"],
    ]) {
      assert.equal(Boolean(pkg.dependencies[dep]), enabled);
      assert.equal(Boolean(lock.packages["node_modules/" + dep]), enabled);
    }
    const entry = await readFile(
      path.join(dir, "src/lib/motion/engine.ts"),
      "utf8",
    );
    assert.ok(entry.includes(name === "standard" ? "./gsap" : "./native"));
    assert.equal(entry.includes('"./text"'), name === "split");
  }
});

test("Sanity is opt-in and requires an explicit, consistent dataset", async (t) => {
  const folder = await mkdtemp(path.join(os.tmpdir(), "lumos-sanity-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const file = new URL("../templates/sanity/studio.js.tpl", import.meta.url);
  try {
    await access(file);
  } catch {
    return t.skip("Generator templates live in the maintained starter");
  }
  const script = fileURLToPath(
    new URL("../scripts/create-project.mjs", import.meta.url),
  );
  const dir = path.join(folder, "site");
  const create = (...args) =>
    spawnSync(process.execPath, [script, dir, "--cms=sanity", ...args], {
      encoding: "utf8",
    });
  const project = "--sanity-project=abc123";
  assert.notEqual(create(project).status, 0);
  assert.notEqual(create(project, "--sanity-dataset=../bad").status, 0);
  assert.notEqual(
    create(project, "--sanity-dataset=preview", "--cms=local").status,
    0,
  );
  const result = create(project, "--sanity-dataset=preview");
  assert.equal(result.status, 0, result.stderr);
  const read = (file) => readFile(path.join(dir, file), "utf8");
  assert.match(await read("studio/sanity.config.js"), /dataset: "preview"/);
  assert.match(await read("studio/sanity.config.js"), /projectId: "abc123"/);
  const loader = await read("src/content.config.ts");
  assert.match(loader, /abc123\.api\.sanity\.io.*\/query\/preview/);
  assert.match(loader, /perspective: "published"/);
  assert.match(await read("studio/sanity.config.js"), /ProjectPreview/);
  assert.match(await read("wrangler.jsonc"), /studio\/\*/);
  assert.match(await read("studio/ProjectPreview.jsx"), /displayed/);
  assert.match(await read("docs/sanity.md"), /Automatic publishing/);
  assert.match(await read("tests/draft-preview.mjs"), /renderProject/);
  assert.match(await read("worker/index.mjs"), /handleContact/);
  assert.match(
    JSON.parse(await read("package.json")).scripts.deploy,
    /build:site/,
  );
  assert.match(await read("scripts/build-site.mjs"), /lumos-preview/);
  assert.match(
    JSON.parse(await read("package.json")).scripts["build:cloudflare"],
    /studio ci/,
  );
  assert.doesNotMatch(loader, /__PROJECT__|__DATASET__|snapshot/);
  assert.doesNotMatch(await read(".gitignore"), /^studio\/$/m);
  for (const name of [
    "src/pages/projects/[slug].astro",
    "src/pages/projects/index.astro",
    "src/components/content/ProjectSection.astro",
    "redirects.json",
  ])
    await access(path.join(dir, name));
  await assert.rejects(access(path.join(dir, ".env")));
});

test("redirect rules reject loops, chains, duplicate paths and unsafe destinations", async () => {
  const { redirectRules } = await import("../scripts/static-seo.mjs");
  const row = { from: "/old", to: "/projects", status: 301 };
  assert.equal(redirectRules([row]), "/old /projects 301\n");
  for (const to of [
    "/old",
    "/OLD",
    "//remote",
    "/api/contact",
    "/x\n/y",
    "https://example.com",
  ])
    assert.throws(() => redirectRules([{ ...row, to }]));
  assert.throws(() => redirectRules([row, row]));
  assert.throws(() =>
    redirectRules([row, { ...row, from: "/projects", to: "/new" }]),
  );
  assert.throws(() => redirectRules([{ ...row, status: 200 }]));
});

test("sitemap filter follows rendered robots metadata", async (t) => {
  const { staticSeo } = await import("../scripts/static-seo.mjs");
  const dir = await mkdtemp(path.join(os.tmpdir(), "lumos-seo-"));
  const { pathToFileURL } = await import("node:url");
  t.after(() => rm(dir, { recursive: true, force: true }));
  const seo = staticSeo([]);
  const build = () =>
    seo.integration.hooks["astro:build:done"]({
      dir: pathToFileURL(dir + path.sep),
      pages: [{ pathname: "" }],
    });
  await writeFile(
    path.join(dir, "index.html"),
    '<head><meta name="robots" content="noindex, nofollow"></head>',
  );
  await build();
  assert.equal(seo.include("https://example.com/"), false);
  await writeFile(path.join(dir, "index.html"), "<head></head>");
  await build();
  assert.equal(seo.include("https://example.com/"), true);
});
