import { dependencies } from "../../package.json";

export const stories = [
  {
    mode: "up",
    label:
      "gsap" in dependencies
        ? "Project default · GSAP"
        : "Project default · Native",
    copy: "A single movement.",
  },
  {
    mode: "native",
    label: "Web Animations API",
    copy: "Motion in the browser.",
  },
  ...("kugiri" in dependencies
    ? [
        {
          mode: "lines",
          label: "Kugiri · Lines",
          copy: "A line breaks where the words find their edge.",
        },
        { mode: "words", label: "Kugiri · Words", copy: "One word at a time." },
      ]
    : []),
];
