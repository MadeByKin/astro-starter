import ProjectPreview from "./ProjectPreview.jsx";
import { defineConfig, defineType } from "sanity";
import { structureTool } from "sanity/structure";

export default defineConfig({
  name: "default",
  title: "Site content",
  projectId: "__PROJECT__",
  dataset: "__DATASET__",
  plugins: [
    structureTool({
      defaultDocumentNode(S, { schemaType }) {
        return schemaType === "project"
          ? S.document().views([
              S.view.form(),
              S.view.component(ProjectPreview).title("Preview"),
            ])
          : S.document();
      },
    }),
  ],
  schema: {
    types: [
      defineType({
        name: "site",
        type: "document",
        title: "Site",
        fields: [
          { name: "title", type: "string" },
          { name: "description", type: "text" },
        ],
      }),
      defineType({
        name: "person",
        type: "document",
        title: "Person",
        fields: [
          { name: "name", type: "string" },
          { name: "role", type: "string" },
        ],
      }),
      defineType({
        name: "project",
        type: "document",
        title: "Project",
        fields: [
          {
            name: "title",
            type: "string",
            validation: (Rule) => Rule.required(),
          },
          {
            name: "slug",
            type: "slug",
            options: { source: "title" },
            validation: (Rule) => Rule.required(),
          },
          { name: "summary", type: "text" },
          { name: "lead", type: "reference", to: [{ type: "person" }] },
          { name: "cover", type: "image" },
          { name: "alt", type: "string" },
          { name: "videoUrl", type: "url" },
          {
            name: "sections",
            type: "array",
            title: "Project content",
            of: [
              {
                type: "block",
                styles: [
                  { title: "Paragraph", value: "normal" },
                  { title: "Heading", value: "h2" },
                ],
                lists: [],
                marks: {
                  decorators: [
                    { title: "Bold", value: "strong" },
                    { title: "Italic", value: "em" },
                  ],
                  annotations: [],
                },
              },
              {
                type: "image",
                fields: [
                  {
                    name: "alt",
                    type: "string",
                    validation: (Rule) => Rule.required(),
                  },
                ],
              },
              {
                type: "object",
                name: "video",
                title: "HLS video",
                fields: [
                  {
                    name: "url",
                    type: "url",
                    validation: (Rule) => Rule.required(),
                  },
                  {
                    name: "label",
                    type: "string",
                    validation: (Rule) => Rule.required(),
                  },
                ],
              },
            ],
          },
          { name: "seoTitle", type: "string", title: "Search title" },
          { name: "seoDescription", type: "text", title: "Search description" },
          { name: "noindex", type: "boolean" },
        ],
      }),
    ],
  },
});
