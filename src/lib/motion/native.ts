type Tick = (time: number, deltaMs: number, frame: number) => void;
const ticks = new Set<Tick>();
let request = 0;
let previous = 0;
let frame = 0;

function run(now: number) {
  const delta = previous ? now - previous : 0;
  previous = now;
  frame++;
  request = requestAnimationFrame(run);
  for (const tick of [...ticks]) {
    if (!ticks.has(tick)) continue;
    try {
      tick(now / 1000, delta, frame);
    } catch (error) {
      console.error("Motion subscriber failed", error);
    }
  }
}

export const clock = {
  add(tick: Tick) {
    ticks.add(tick);
    if (!request) request = requestAnimationFrame(run);
  },
  remove(tick: Tick) {
    ticks.delete(tick);
    if (!ticks.size) {
      cancelAnimationFrame(request);
      previous = request = 0;
    }
  },
};

export const scrollHooks: { refresh?(): void; update?(): void } = {};

export function onEntry(element: HTMLElement, start: () => void) {
  let disposed = false;
  const observer = new IntersectionObserver(
    (entries) => {
      if (
        disposed ||
        !element.isConnected ||
        !entries.some((entry) => entry.isIntersecting)
      )
        return;
      observer.disconnect();
      start();
    },
    { rootMargin: "0px 0px -" + Math.round(innerHeight * 0.08) + "px 0px" },
  );
  observer.observe(element);
  return () => {
    disposed = true;
    observer.disconnect();
  };
}

export function rise(
  element: HTMLElement,
  distance: number,
  duration: number,
  delay = 0,
) {
  return element.animate(
    [{ translate: "0 " + distance + "rem" }, { translate: "0 0" }],
    {
      duration: duration * 1000,
      delay,
      fill: "backwards",
      easing: "cubic-bezier(.215,.61,.355,1)",
    },
  );
}

export function reveal(
  element: HTMLElement,
  distance: number,
  duration: number,
) {
  let animation: Animation | undefined;
  const stop = onEntry(element, () => {
    animation = rise(element, distance, duration);
  });
  return () => {
    stop();
    animation?.cancel();
  };
}
