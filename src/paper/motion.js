/* true when the visitor has asked for less motion */
export const still = matchMedia('(prefers-reduced-motion:reduce)').matches

/* true when the list sits beside the sheet; the same query as `desk` in index.css */
export const beside = matchMedia('(orientation: landscape) and (min-width: 480px)')

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  x = clamp((x - a) / (b - a))
  return x * x * (3 - 2 * x)
}
