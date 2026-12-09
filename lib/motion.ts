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
