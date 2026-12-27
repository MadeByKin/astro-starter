---
name: astro-starter-sanity
description: Plan and verify a Stacki and Sanity connection for an isolated Astro Starter project.
---

Read docs/stacki.md and the CMS skill. Confirm the intended project and dataset before writing. Keep credentials outside source. Verify Stacki-to-Sanity and Sanity-to-Stacki edits separately, including draft visibility, conflict handling and deletion. Use published content for production. Verify the actual deployed result separately from editor sync and avoid duplicate hosting pipelines.

Use docs/sanity.md for generated profiles. Reopen Stacki items after external edits. The tested version can overwrite a newer edit without a conflict prompt. Confirm both project ID and dataset across Studio, Astro and the editor. Preserve the server-only viewer token boundary.

For Sanity-driven publishing, run npm run build:site locally, deploy with Workers Builds and verify a signed-in Project preview plus public route creation and removal. Keep the deploy hook URL out of code and logs. Leave Stacki Hosting off.
