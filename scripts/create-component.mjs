import { mkdir, writeFile, unlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const [name, ...extra] = process.argv.slice(2);
if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name) || extra.length) {
  throw new Error("Usage: npm run create:component -- ProjectCaption");
}
const src = fileURLToPath(new URL("../src/", import.meta.url));
const dir = path.join(src, "components/content");
await mkdir(dir, { recursive: true });
const file = path.join(dir, name + ".astro");
const story = path.join(src, "catalogue", name + ".story.astro");
await writeFile(
  file,
  `---
import { slotContent } from "@/utils/slots.ts";

interface Props {
  /** Set to \`false\` to omit the component. */
  render?: boolean;
}

const { render = true } = Astro.props;
const content = await slotContent(Astro.slots);
---

{render && content && <div><Fragment set:html={content} /></div>}
`,
  { flag: "wx" },
);
try {
  await writeFile(
    story,
    `---
import ${name} from "@/components/content/${name}.astro";
---

<${name}>Example content for ${name}</${name}>
`,
    { flag: "wx" },
  );
} catch (error) {
  await unlink(file);
  throw error;
}
console.log("Created", file, story);
