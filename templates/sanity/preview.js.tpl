// Only the signed-in Studio supplies draft fields. Never put data in a URL or send it to the site.
export function renderProject(doc, project, lead, imageUrl) {
  const find = (key) => doc.querySelector("[data-preview-" + key + "]");
  const end = find("end");
  if (!end) throw new Error("Missing Lumos project frame");
  for (const node of doc.querySelectorAll("[data-preview-block]"))
    node.remove();
  const field = (key, value) => {
    const node = find(key);
    node.hidden = !value;
    node.textContent = value || "";
  };
  field("title", project.title || "Untitled project");
  field("summary", project.summary);
  field("lead", lead ? "Design lead · " + lead : "");
  for (const a of doc.querySelectorAll("a")) a.removeAttribute("href");
  const append = (type) => {
    const node = find(type).content.firstElementChild.cloneNode(true);
    node.dataset.previewBlock = "";
    end.before(node);
    return node;
  };
  const picture = (image, alt) => {
    const url = imageUrl(image);
    if (!url) return;
    const node = append("image");
    node.alt = alt || "";
    node.src = url;
  };
  if (project.cover) picture(project.cover, project.alt);
  if (project.videoUrl)
    append("video").textContent = "Video · " + (project.title || "Project");
  for (const block of project.sections || []) {
    if (block._type === "image") picture(block, block.alt);
    if (block._type === "video")
      append("video").textContent = "Video · " + (block.label || "Untitled");
    if (block._type !== "block") continue;
    const node = append(block.style === "h2" ? "heading" : "text");
    node.replaceChildren();
    for (const span of block.children || []) {
      let content = doc.createTextNode(span.text || "");
      for (const mark of ["em", "strong"]) {
        if (!span.marks?.includes(mark)) continue;
        const wrapper = doc.createElement(mark);
        wrapper.append(content);
        content = wrapper;
      }
      node.append(content);
    }
  }
}
