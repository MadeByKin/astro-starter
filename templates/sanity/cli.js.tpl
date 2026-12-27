import { defineCliConfig } from "sanity/cli";
export default defineCliConfig({
  api: { projectId: "__PROJECT__", dataset: "__DATASET__" },
  project: { basePath: "/studio" },
});
