import type { ScrollTrigger } from "gsap/ScrollTrigger";
import { addGate, getLenis, glideTo } from "./scroll";

/**
 * Turns a pinned section into steps. Inside it, one wheel gesture moves
 * exactly one step: the page glides there and ignores the rest of that
 * gesture (trackpads keep sending events for a second or so). At the first
 * and last step the gesture is let through, so you scroll on out.
 * If the page stops between steps any other way (scrollbar, keys), it
 * settles on the nearest one.
 * `steps` are positions along the pin, from 0 (start) to 1 (end).
 */
export function stepThrough(st: ScrollTrigger, steps: number[], duration = 1.15) {
  const pos = (k: number) => st.start + steps[k] * (st.end - st.start);
  let busy = false;
  let lastEvent = 0;
  let spent = false;

  const go = (k: number) => {
    busy = true;
    spent = true;
    glideTo(pos(k), duration, () => {
      busy = false;
    }, true);
  };

  // Where are we, as a fractional step?
  const where = (y: number) => {
    let k = 0;
    while (k < steps.length - 1 && pos(k + 1) <= y + 2) k++;
    const a = pos(k);
    const b = pos(Math.min(k + 1, steps.length - 1));
    return { k, frac: b > a ? (y - a) / (b - a) : 0 };
  };

  const off = addGate((d) => {
    if (d.event.type !== "wheel") return true;
    const y = getLenis()?.scroll ?? window.scrollY;
    if (y < st.start - 2 || y > st.end + 2) return true;
    const now = performance.now();
    const gap = now - lastEvent;
    lastEvent = now;
    if (gap > 220) spent = false;
    const dir = Math.sign(d.deltaY);
    if (!dir) return true;

    const stop = () => {
      if (d.event.cancelable) d.event.preventDefault();
      return false;
    };
    if (busy || spent) return stop();

    const { k, frac } = where(y);
    const atStep = frac < 0.01;
    let target: number;
    if (atStep) target = k + dir;
    else if (dir > 0) target = frac < 0.35 ? k : k + 1;
    else target = frac > 0.65 ? k + 1 : k;

    if (target < 0 || target > steps.length - 1) return true;
    go(target);
    return stop();
  });

  // Fallback for the scrollbar, keys and touch: settle once scrolling stops.
  let timer = 0;
  let dir = 1;
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    if (y !== lastY) dir = y > lastY ? 1 : -1;
    lastY = y;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (busy || getLenis()?.isScrolling) return;
      const yy = window.scrollY;
      if (yy <= st.start + 2 || yy >= st.end - 2) return;
      const { k, frac } = where(yy);
      const lean = dir > 0 ? frac > 0.18 : frac > 0.82;
      const target = Math.min(steps.length - 1, k + (lean ? 1 : 0));
      if (Math.abs(pos(target) - yy) > 4) glideTo(pos(target), 0.9);
    }, 180);
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  return {
    goTo: (k: number) => go(Math.max(0, Math.min(steps.length - 1, k))),
    kill: () => {
      off();
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    },
  };
}
