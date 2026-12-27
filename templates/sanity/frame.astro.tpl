---
import Layout from "@/layouts/BaseLayout.astro";
import Section from "@/components/wrapper/Section.astro";
import ContentWrapper from "@/components/wrapper/ContentWrapper.astro";
import Heading from "@/components/typography/Heading.astro";
import Paragraph from "@/components/typography/Paragraph.astro";
import ButtonWrapper from "@/components/wrapper/ButtonWrapper.astro";
import Button from "@/components/Button.astro";
import { SITE_NAME } from "@/consts";
---
<Layout title="Project preview" theme="dark" noindex>
  <Section theme="brand">
    <ContentWrapper>
      <Paragraph variant="small">{SITE_NAME} / PROJECT</Paragraph>
      <Heading tag="h1" variant="display" data-preview-title>Untitled project</Heading>
      <Paragraph data-preview-summary variant="large" maxWidth={37}>Summary</Paragraph>
      <Paragraph data-preview-lead>Design lead</Paragraph>
      <template data-preview-heading><Heading tag="h2">Heading</Heading></template>
      <template data-preview-text><Paragraph>Paragraph</Paragraph></template>
      <template data-preview-image><img alt="" loading="lazy" /></template>
      <template data-preview-video><Paragraph variant="small">Video</Paragraph></template>
      <ButtonWrapper data-preview-end><Button href="/projects">All projects</Button></ButtonWrapper>
    </ContentWrapper>
  </Section>
</Layout>
