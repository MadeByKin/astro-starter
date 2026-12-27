---
import type { CollectionEntry } from "astro:content";
import Img from "@/components/media/Img.astro";
import HlsPlayer from "@/components/media/HlsPlayer.astro";
import Heading from "@/components/typography/Heading.astro";
import Paragraph from "@/components/typography/Paragraph.astro";

interface Props {
  /** Set to `false` to omit the component. */
  render?: boolean;
  /** Editorial block from the project document. */
  section: NonNullable<CollectionEntry<"projects">["data"]["sections"]>[number];
}

const { render = true, section } = Astro.props;
const Text =
  section?._type === "block" && section.style === "h2" ? Heading : Paragraph;
---

{render &&
  section &&
  (section._type === "image" ? (
    <Img
      src={section.image.url}
      width={section.image.width}
      height={section.image.height}
      alt={section.alt}
    />
  ) : section._type === "video" ? (
    <HlsPlayer src={section.url} label={section.label} lazy={true} />
  ) : (
    <Text>
      {section.children.map(({ text, marks }) => {
        const value = marks.includes("em") ? <em>{text}</em> : text;
        return marks.includes("strong") ? <strong>{value}</strong> : value;
      })}
    </Text>
  ))}
