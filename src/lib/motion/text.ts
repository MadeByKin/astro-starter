import { splitText } from "kugiri";
import { rise } from "./native";

// One-shot plain text only. Restore real text as soon as layout changes or the reveal ends.
export function revealText(
  element: HTMLElement,
  distance: number,
  duration: number,
) {
  if (element.children.length || !element.textContent?.trim()) return;
  const words = element.dataset.reveal === "words";
  const split = splitText(element, { type: words ? ["words"] : ["lines"] });
  const units = words ? split.words : split.lines;
  const animations: Animation[] = [];
  const width = element.getBoundingClientRect().width;
  const observer = new ResizeObserver(() => {
    if (width !== element.getBoundingClientRect().width) cleanup();
  });
  let done = false;
  function cleanup() {
    if (done) return;
    done = true;
    observer.disconnect();
    document.fonts.removeEventListener("loadingdone", cleanup);
    for (const animation of animations) animation.cancel();
    // Preserve a replacement inserted by the editor during animation.
    if (units.every((unit) => element.contains(unit))) split.revert();
  }
  try {
    observer.observe(element);
    document.fonts.addEventListener("loadingdone", cleanup);
    units.forEach((unit, i) =>
      animations.push(
        rise(unit, distance, duration, Math.min(400, i * (words ? 35 : 70))),
      ),
    );
    void Promise.all(animations.map((animation) => animation.finished)).then(
      cleanup,
      cleanup,
    );
    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}
