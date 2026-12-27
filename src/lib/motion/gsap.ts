import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
// Keep the starter's existing timing for GSAP animations.
gsap.ticker.lagSmoothing(0);
export { gsap, ScrollTrigger };

export const clock = gsap.ticker;
export const scrollHooks = {
  refresh: () => ScrollTrigger.refresh(),
  update: () => ScrollTrigger.update(),
};

export function reveal(
  element: HTMLElement,
  distance: number,
  duration: number,
) {
  const context = gsap.context(() => {
    gsap.from(element, {
      y: distance + "rem",
      duration,
      ease: "power2.out",
      scrollTrigger: { trigger: element, start: "top 92%", once: true },
    });
  }, element);
  return () => context.revert();
}
