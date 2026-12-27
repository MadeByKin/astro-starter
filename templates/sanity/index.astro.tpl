---
import { getCollection } from "astro:content";
import { SITE_NAME } from "@/consts";
import Layout from "@/layouts/BaseLayout.astro";
import Section from "@/components/wrapper/Section.astro";
import ContentWrapper from "@/components/wrapper/ContentWrapper.astro";
import Heading from "@/components/typography/Heading.astro";
import Paragraph from "@/components/typography/Paragraph.astro";
import ButtonWrapper from "@/components/wrapper/ButtonWrapper.astro";
import Button from "@/components/Button.astro";
const projects = await getCollection("projects");
---

<Layout title="Projects" theme="dark" schemaType="CollectionPage">
  <Section paddingTop="small" paddingBottom="small">
    <Paragraph variant="small">{SITE_NAME}</Paragraph>
    <Heading tag="h1" variant="display" data-reveal="up">
      Selected projects
    </Heading>
  </Section>
  {!projects.length && (
    <Section>
      <Paragraph>No published projects yet.</Paragraph>
    </Section>
  )}
  {projects.map(({ data }) => (
    <Section theme="brand" paddingTop="small">
      <ContentWrapper>
        <Heading tag="h2">{data.title}</Heading>
        <Paragraph maxWidth={40}>{data.summary}</Paragraph>
        <ButtonWrapper>
          <Button href={"/projects/" + data.slug}>View project</Button>
        </ButtonWrapper>
      </ContentWrapper>
    </Section>
  ))}
</Layout>
