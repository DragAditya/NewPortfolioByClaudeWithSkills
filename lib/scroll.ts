import type Lenis from "lenis";

/** The page's one Lenis instance, so any section can glide to a position. */
let instance: Lenis | null = null;

export function setLenis(l: Lenis | null) {
  instance = l;
}

export function getLenis(): Lenis | null {
  return instance;
}

/** Smoothly scroll to a pixel position, through Lenis when it is running. */
export function glideTo(y: number, duration = 1.1) {
  if (instance) instance.scrollTo(y, { duration, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y, behavior: "smooth" });
}
