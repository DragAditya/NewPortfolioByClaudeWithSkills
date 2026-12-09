import type { ScrollTrigger } from "gsap/ScrollTrigger";
import { getLenis, glideTo } from "./scroll";

/**
 * Once scrolling stops inside a pinned section, glide to the nearest step so
 * nothing is left half-way through a transition. It leans the way you were
 * already scrolling, so a small nudge is enough to move on.
 * `steps` are positions along the pin, from 0 (start) to 1 (end).
 */
export function settleOnSteps(st: ScrollTrigger, steps: number[]) {
  let timer = 0;
  let dir = 1;
  let lastY = window.scrollY;

  const settle = () => {
    const y = window.scrollY;
    if (y <= st.start + 2 || y >= st.end - 2) return;
    const f = (y - st.start) / (st.end - st.start);
    let k = 0;
    while (k < steps.length - 1 && steps[k + 1] <= f) k++;
    const a = steps[k];
    const b = steps[Math.min(k + 1, steps.length - 1)];
    const frac = b > a ? (f - a) / (b - a) : 0;
    const lean = dir > 0 ? frac > 0.18 : frac > 0.82;
    const target = lean ? b : a;
    const ty = st.start + target * (st.end - st.start);
    if (Math.abs(ty - y) > 4) glideTo(ty, 0.9);
  };

  const onScroll = () => {
    const y = window.scrollY;
    if (y !== lastY) dir = y > lastY ? 1 : -1;
    lastY = y;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (getLenis()?.isScrolling) return;
      settle();
    }, 170);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("scroll", onScroll);
    window.clearTimeout(timer);
  };
}
