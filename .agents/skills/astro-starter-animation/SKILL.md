---
name: astro-starter-animation
description: Choose and integrate animation libraries, native reveals and optional Kugiri splitting for Astro Starter projects.
---

Read docs/motion.md and the interaction skill for lifecycle rules. Check package.json and src/lib/motion/engine.ts before selecting a library. Keep the project default unless a specific interaction benefits from another tool.

Use CSS for simple states, data-reveal="up" for the project default, "native" for WAAPI and "lines" or "words" on plain text with Kugiri installed. Revert splits after completion or cancellation. Use scoped GSAP contexts for timelines when installed. For another library, dispose its work through the instance Scope. Keep Alpacka and the shared frame clock.

Test policy changes mid-animation, editor replacement, repeated navigation and removal. Run TEST_KUGIRI=1 with the browser suite when the splitter is present. Verify native builds without GSAP installed.
