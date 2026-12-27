import { defineCollection } from "astro:content";
import { z } from "astro/zod";

const query = `*[_type == "project"] | order(title asc, _id asc){
  sections[]{
    _type,
    _type == "block" => {style, children[]{_type,text,marks},listItem},
    _type == "image" => {alt, "image":asset->{url,"width":metadata.dimensions.width,"height":metadata.dimensions.height}},
    _type == "video" => {url,label}
  },
  title, "slug": slug.current, summary, noindex, seoTitle, seoDescription,
  "lead": lead->name, "hasLead": defined(lead._ref),
  "siteDescription": *[_type == "site"] | order(_id asc)[0].description,
  "cover": cover.asset->{url, "width": metadata.dimensions.width, "height": metadata.dimensions.height},
  "hasCover": defined(cover.asset._ref), alt, videoUrl
}`;
const text = z.string().trim().nullish();
const image = z.object({
  url: z
    .url()
    .refine((value) => value.startsWith("https://cdn.sanity.io/images/")),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});
const playlist = z.url().refine((value) => {
  const url = new URL(value);
  return (
    url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    url.pathname.endsWith(".m3u8")
  );
}, "Use an HTTPS HLS playlist");
const schema = z.object({
  title: z.string().trim().min(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  summary: text,
  lead: text,
  alt: text,
  seoTitle: text,
  seoDescription: text,
  siteDescription: text,
  noindex: z.boolean().nullish(),
  cover: image.nullish(),
  videoUrl: playlist.nullish(),
  sections: z
    .array(
      z.discriminatedUnion("_type", [
        z.object({
          _type: z.literal("block"),
          style: z.enum(["normal", "h2"]),
          listItem: z.nullish(z.never()),
          children: z.array(
            z.object({
              _type: z.literal("span"),
              text: z.string(),
              marks: z.array(z.enum(["em", "strong"])).default([]),
            }),
          ),
        }),
        z.object({
          _type: z.literal("image"),
          image,
          alt: z.string().trim().min(1),
        }),
        z.object({
          _type: z.literal("video"),
          url: playlist,
          label: z.string().trim().min(1),
        }),
      ]),
    )
    .nullish(),
});
const row = schema.extend({ hasLead: z.boolean(), hasCover: z.boolean() });
const projects = defineCollection({
  schema,
  loader: async () => {
    const url = new URL(
      "https://__PROJECT__.api.sanity.io/v2025-02-19/data/query/__DATASET__",
    );
    url.search = new URLSearchParams({
      query,
      perspective: "published",
    }).toString();
    const token = import.meta.env.SANITY_VIEW_TOKEN;
    const response = await fetch(url, {
      headers: token ? { Authorization: "Bearer " + token } : {},
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok)
      throw new Error("Sanity project query failed (" + response.status + ")");
    const records = row.array().parse((await response.json()).result);
    const seen = new Set<string>();
    return records.map(({ hasLead, hasCover, ...project }) => {
      if (seen.has(project.slug))
        throw new Error("Duplicate project slug: " + project.slug);
      if (hasLead && !project.lead)
        throw new Error("Unresolved person on " + project.slug);
      if (hasCover && (!project.cover || !project.alt))
        throw new Error("Missing cover or alt text on " + project.slug);
      seen.add(project.slug);
      return { ...project, id: project.slug };
    });
  },
});
export const collections = { projects };
