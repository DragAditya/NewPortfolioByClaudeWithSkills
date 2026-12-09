export function reducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function finePointer(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

/** Wide enough for pinned, scroll-driven chapters. Below this the page scrolls normally. */
export function wideLayout(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(min-width: 1101px)").matches;
}

/**
 * Phones, tablets and low-end machines. These get the same design with
 * cheaper rendering: lower canvas resolution, and canvases hold still while
 * a finger is scrolling the page.
 */
export function lowPower(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  return coarse || (nav.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory || 8) <= 4;
}

let lastScroll = -1e9;
let tracking = false;
/** True while the page is moving, and for a short moment after. */
export function scrolling(): boolean {
  if (typeof window === "undefined") return false;
  if (!tracking) {
    tracking = true;
    window.addEventListener("scroll", () => (lastScroll = performance.now()), { passive: true });
  }
  return performance.now() - lastScroll < 140;
}
