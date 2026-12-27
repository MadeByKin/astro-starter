---
name: astro-starter-seo
description: Review Astro Starter metadata, project search overrides, sitemap inclusion and Cloudflare static redirects before launch or migration.
---

Inspect src/consts.ts, BaseHead.astro, scripts/static-seo.mjs and redirects.json. For Sanity, read docs/sanity.md and inspect the actual loader. Compare the rendered title, canonical, robots, social metadata and JSON-LD with the public origin and published content. Verify dist/sitemap-0.xml includes an indexable detail route and excludes noindex routes. Do not treat noindex as access control.

Follow docs/cloudflare.md for local redirect rules. Check the generated dist/_redirects and verify status and Location at the intended hosting destination when available. Preserve the contact Worker. Keep build checks and deployed verification distinct.
