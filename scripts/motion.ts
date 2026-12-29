// Motion that answers scrolling, once for each element. Without scripts, or if the user wants less motion,
// everything simply stands there.
//   data-rise: comes up into place   data-grow: a bar that grows from the left
//   data-count: its number counts up   data-opening: opens a window in the time that the app needs
import { calm } from "./pixels";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Calls `then` once a good part of the element is on screen. */
function whenSeen(el: Element, then: () => void, margin = "0px 0px -12% 0px") {
  const seen = new IntersectionObserver((all) => {
    if (!all.some((x) => x.isIntersecting)) return;
    seen.disconnect();
    then();
  }, { rootMargin: margin });
  seen.observe(el);
}

function fresh(root: ParentNode, name: string) {
  const found = [...root.querySelectorAll<HTMLElement>(`[data-${name}]:not([data-${name}-ready])`)];
  found.forEach((el) => el.setAttribute(`data-${name}-ready`, ""));
  return found;
}

function initOpening(el: HTMLElement) {
  const [clock, app, start] = ["clock", "app", "start"].map((n) => el.querySelector<HTMLElement>(`[data-${n}]`)!) as [HTMLElement, HTMLElement, HTMLElement];
  const needs = Number(el.dataset.opening);
  let run = 0;
  const open = () => {
    const mine = ++run;
    app.style.visibility = "hidden";
    clock.textContent = "0.00 s";
    // A moment to look, so that the start isn't missed.
    setTimeout(() => {
      const from = performance.now();
      const tick = (now: number) => {
        if (mine !== run) return;
        const ms = Math.min(needs, Math.max(0, now - from));
        clock.textContent = `${(ms / 1000).toFixed(2)} s`;
        if (ms < needs) return void requestAnimationFrame(tick);
        app.style.visibility = "";
        if (!calm.matches) app.animate([{ opacity: 0.4, transform: "scale(0.985)" }, { opacity: 1, transform: "none" }], { duration: 90, easing: "ease-out" });
      };
      requestAnimationFrame(tick);
    }, 450);
  };
  start.addEventListener("click", open);
  if (!calm.matches) whenSeen(el, open, "0px 0px -45% 0px");
}

export function initMotion(root: ParentNode) {
  fresh(root, "opening").forEach(initOpening);
  if (calm.matches) return;

  fresh(root, "rise").forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.style.opacity = "0";
    whenSeen(el, () => {
      el.style.opacity = "";
      // Neighbours in a row follow one another.
      const delay = el.parentElement!.hasAttribute("data-row") ? ([...el.parentElement!.children].indexOf(el) % 3) * 90 : 0;
      el.animate([{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }], { duration: 700, delay, easing: EASE, fill: "backwards" });
    }, "0px 0px -8% 0px");
  });

  fresh(root, "grow").forEach((el) => {
    el.style.transformOrigin = "left";
    el.style.transform = "scaleX(0)";
    // The parent is watched, since a bar without width is never seen.
    whenSeen(el.parentElement!, () => {
      el.style.transform = "";
      el.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 1100, easing: EASE });
    });
  });

  fresh(root, "count").forEach((el) => {
    const text = el.textContent!.trim();
    const [number, unit] = [text.split(" ")[0]!, text.slice(text.indexOf(" "))];
    const digits = number.split(".")[1]?.length ?? 0;
    whenSeen(el, () => {
      const from = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, Math.max(0, now - from) / 900);
        el.textContent = p < 1 ? (Number(number) * (1 - (1 - p) ** 3)).toFixed(digits) + unit : text;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  });
}
