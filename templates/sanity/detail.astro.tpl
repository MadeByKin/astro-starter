---
import { getCollection, type CollectionEntry } from "astro:content";
import { SITE_NAME } from "@/consts";
import ProjectSection from "@/components/content/ProjectSection.astro";
import Img from "@/components/media/Img.astro";
import HlsPlayer from "@/components/media/HlsPlayer.astro";
import Layout from "@/layouts/BaseLayout.astro";
import Section from "@/components/wrapper/Section.astro";
import ContentWrapper from "@/components/wrapper/ContentWrapper.astro";
import Heading from "@/components/typography/Heading.astro";
import Paragraph from "@/components/typography/Paragraph.astro";
import ButtonWrapper from "@/components/wrapper/ButtonWrapper.astro";
import Button from "@/components/Button.astro";
export async function getStaticPaths() {
  return (await getCollection("projects")).map(({ data }) => ({
    params: { slug: data.slug },
    props: { project: data },
  }));
}
type Props = { project: CollectionEntry<"projects">["data"] };
const { project } = Astro.props;
---

<Layout
  title={project.seoTitle || project.title}
  description={
    project.seoDescription ||
    project.summary ||
    project.siteDescription ||
    undefined
  }
  image={project.cover?.url}
  theme="dark"
  noindex={project.noindex || undefined}
>
  <Section theme="brand">
    <ContentWrapper>
      <Paragraph variant="small">{SITE_NAME} / PROJECT</Paragraph>
      <Heading tag="h1" variant="display" data-reveal="up">
        {project.title}
      </Heading>
      <Paragraph variant="large" maxWidth={37}>
        {project.summary}
      </Paragraph>
      {project.lead && <Paragraph>Design lead · {project.lead}</Paragraph>}
      {project.cover && (
        <Img
          src={project.cover.url}
          width={project.cover.width}
          height={project.cover.height}
          alt={project.alt ?? ""}
        />
      )}
      {project.videoUrl && (
        <HlsPlayer src={project.videoUrl} label={project.title} lazy={true} />
      )}
      {project.sections?.map((section) => (
        <ProjectSection section={section} />
      ))}
      <ButtonWrapper>
        <Button href="/projects">All projects</Button>
      </ButtonWrapper>
    </ContentWrapper>
  </Section>
</Layout>
