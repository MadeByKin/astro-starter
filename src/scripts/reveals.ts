import { loadText, reveal } from "@/lib/motion/engine";
import { onEntry, reveal as nativeReveal } from "@/lib/motion/native";
import { observeMotion } from "@/lib/motion/policy";
import { Scope } from "@/lib/motion/scope";

const selector = "[data-reveal]";
const attributes = [
  "data-reveal",
  "data-reveal-distance",
  "data-reveal-duration",
];

/** Shared sitewide effect. Semantic tags never opt an element into animation. */
export function installReveals(lifetime: Scope) {
  const instances = new Map<HTMLElement, { scope: Scope; signature: string }>();
  let paused = false;
  let frame = 0;
  const clear = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    instances.forEach(({ scope }) => scope.dispose());
    instances.clear();
  };
  const number = (
    value: string | undefined,
    fallback: number,
    min: number,
    max: number,
  ) => {
    const parsed = value === undefined ? NaN : Number(value);
    return Number.isFinite(parsed)
      ? Math.min(max, Math.max(min, parsed))
      : fallback;
  };
  const scan = () => {
    if (paused || lifetime.signal.aborted) return;
    for (const [element, instance] of instances) {
      if (!element.isConnected || !element.matches(selector)) {
        instance.scope.dispose();
        instances.delete(element);
      }
    }
    document.querySelectorAll<HTMLElement>(selector).forEach((element) => {
      const signature = JSON.stringify(
        attributes.map((name) => element.getAttribute(name)),
      );
      if (instances.get(element)?.signature === signature) return;
      instances.get(element)?.scope.dispose();
      const scope = new Scope();
      instances.set(element, { scope, signature });
      let effect: Scope | undefined;
      scope.defer(() => effect?.dispose());
      try {
        observeMotion(scope, (allowed) => {
          if (!allowed) {
            effect?.dispose();
            effect = undefined;
            return;
          }
          const mode = element.dataset.reveal;
          if (effect || mode === "off") return;
          const active = new Scope();
          effect = active;
          const distance = number(element.dataset.revealDistance, 1.5, 0, 4);
          const duration = number(element.dataset.revealDuration, 0.7, 0.1, 2);
          if (mode === "words" || mode === "lines") {
            active.defer(
              onEntry(element, async () => {
                try {
                  const [module] = await Promise.all([
                    loadText(),
                    document.fonts.ready,
                  ]);
                  if (!module || active.signal.aborted || !element.isConnected)
                    return;
                  const cleanup = module.revealText(
                    element,
                    distance,
                    duration,
                  );
                  if (cleanup) active.defer(cleanup);
                } catch (error) {
                  console.error("Text reveal failed", error);
                }
              }),
            );
          } else {
            active.defer(
              (mode === "native" ? nativeReveal : reveal)(
                element,
                distance,
                duration,
              ),
            );
          }
        });
      } catch (error) {
        scope.dispose();
        console.error("Reveal enhancement failed", error);
      }
    });
  };
  const queue = () => {
    if (frame || paused) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      scan();
    });
  };
  const suspend = () => {
    paused = true;
    clear();
  };
  const resume = () => {
    paused = false;
    scan();
  };
  document.addEventListener("astro:before-swap", suspend, {
    signal: lifetime.signal,
  });
  document.addEventListener("astro:after-swap", resume, {
    signal: lifetime.signal,
  });
  document.addEventListener("astro:page-load", resume, {
    signal: lifetime.signal,
  });
  document.addEventListener(
    "site:content-updated",
    () => {
      clear();
      scan();
    },
    { signal: lifetime.signal },
  );
  window.addEventListener("pagehide", suspend, { signal: lifetime.signal });
  window.addEventListener("pageshow", resume, { signal: lifetime.signal });
  const observer = lifetime.observe(new MutationObserver(queue));
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: attributes,
  });
  lifetime.defer(clear);
  scan();
}
