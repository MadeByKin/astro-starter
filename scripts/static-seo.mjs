import { readFile, writeFile } from "node:fs/promises";

// Redirects are exact, same-site paths. Keep endpoint and asset routing out of the table.
export function redirectRules(rows) {
  if (!Array.isArray(rows)) throw new Error("Expected an array of redirects");
  const sources = new Set();
  const valid = (value) =>
    typeof value === "string" &&
    /^\/(?:[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*)?$/.test(value) &&
    !/^\/api(?:\/|$)/i.test(value);
  for (const { from, to, status } of rows) {
    if (
      !valid(from) ||
      !valid(to) ||
      ![301, 302].includes(status) ||
      sources.has(from.toLowerCase())
    )
      throw new Error("Invalid or duplicate redirect: " + from);
    sources.add(from.toLowerCase());
  }
  return rows
    .map(({ from, to, status }) => {
      if (sources.has(to.toLowerCase()))
        throw new Error("Redirect chain or loop: " + from);
      return from + " " + to + " " + status + "\n";
    })
    .join("");
}

/** Check generated HTML before the sitemap runs so page-level noindex overrides are respected. */
export function staticSeo(redirects) {
  const hidden = new Set();
  const normalize = (path) => "/" + path.replace(/^\/+|\/+$/g, "");
  return {
    include: (url) => !hidden.has(normalize(new URL(url).pathname)),
    integration: {
      name: "lumos-static-seo",
      hooks: {
        "astro:build:done": async ({ dir, pages }) => {
          hidden.clear();
          for (const { pathname } of pages) {
            const route = normalize(pathname);
            const file = new URL(
              route === "/" ? "index.html" : route.slice(1) + "/index.html",
              dir,
            );
            if (!file.href.startsWith(dir.href))
              throw new Error("Unexpected page output " + pathname);
            const html = await readFile(file, "utf8").catch((error) => {
              if (error.code !== "ENOENT") throw error;
              return "";
            });
            if (
              /<meta\s+name=["']robots["']\s+content=["'][^"']*\bnoindex\b/i.test(
                html.split("</head>")[0],
              )
            )
              hidden.add(route);
          }
          const rules = redirectRules(redirects);
          if (rules)
            await writeFile(new URL("_redirects", dir), rules, { flag: "wx" });
        },
      },
    },
  };
}
