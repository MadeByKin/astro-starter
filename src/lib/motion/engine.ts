// Project default. Keep this boundary independent of individual effects.
export { clock, scrollHooks, reveal } from "./gsap";
type TextModule = {
  revealText(
    element: HTMLElement,
    distance: number,
    duration: number,
  ): void | (() => void);
};
export const loadText: () => Promise<TextModule | undefined> = () =>
  import("./text");
