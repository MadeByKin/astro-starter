// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SITE_URL } from "./src/consts.ts";
import { staticSeo } from "./scripts/static-seo.mjs";
import redirects from "./redirects.json" with { type: "json" };
import { isNoindexRoute } from "./src/utils/seo.ts";

const seo = staticSeo(redirects);
export default defineConfig({
  site: SITE_URL,
  trailingSlash: "never",
  integrations: [
    {
      name: "lumos-catalogue",
      hooks: {
        "astro:config:setup"({ command, injectRoute }) {
          if (command === "dev") {
            injectRoute({
              pattern: "/design-system",
              entrypoint: "./src/catalogue/index.astro",
            });
          }
        },
      },
    },
    seo.integration,
    sitemap({
      filter: (page) =>
        seo.include(page) && !isNoindexRoute(new URL(page).pathname),
    }),
  ],
  fonts: [
    {
      name: "Inter",
      cssVariable: "--font-inter",
      provider: fontProviders.local(),
      options: {
        variants: [
          {
            weight: 400,
            style: "normal",
            src: ["./src/assets/fonts/inter-regular.woff2"],
          },
        ],
      },
    },
  ],
  vite: {
    build: {
      cssTarget: "safari15.4",
      license: { fileName: "licenses/browser-dependencies.md" },
    },
  },
});
