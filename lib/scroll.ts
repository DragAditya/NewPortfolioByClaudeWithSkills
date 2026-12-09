import type Lenis from "lenis";
import type { VirtualScrollData } from "lenis";

/** The page's one Lenis instance, so any section can glide to a position. */
let instance: Lenis | null = null;

export function setLenis(l: Lenis | null) {
  instance = l;
}

export function getLenis(): Lenis | null {
  return instance;
}

export const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const easeInOutQuart = (t: number) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

/** Smoothly scroll to a pixel position, through Lenis when it is running. */
export function glideTo(y: number, duration = 1.1, onDone?: () => void, lock = false) {
  if (instance) instance.scrollTo(y, { duration, easing: easeInOutQuart, lock, force: true, onComplete: () => onDone?.() });
  else {
    window.scrollTo({ top: y, behavior: "smooth" });
    if (onDone) window.setTimeout(onDone, duration * 1000);
  }
}

/**
 * Gates see every wheel gesture before Lenis does. A gate that returns false
 * has handled the gesture itself (and stopped the page from scrolling).
 */
type Gate = (d: VirtualScrollData) => boolean;
const gates = new Set<Gate>();

export function addGate(g: Gate) {
  gates.add(g);
  return () => gates.delete(g);
}

export function runGates(d: VirtualScrollData) {
  for (const g of gates) if (g(d) === false) return false;
  return true;
}
