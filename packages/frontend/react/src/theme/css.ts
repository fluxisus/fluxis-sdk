/**
 * How a component asks for a color or a corner that follows the theme. What is drawn on the
 * widget background goes through here or through a `var(--fluxis-*)`, so a theme reaches it.
 */

/** `color` at `percent` opacity. `color` is usually a `var(--fluxis-*)`. */
export function tint(color: string, percent: number): string {
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}

/**
 * A corner sized against the theme radius, for what sits inside a card and has to stay smaller
 * than it: `scaledRadius(2, 3)` is 0.5rem in the default theme.
 */
export function scaledRadius(numerator: number, denominator: number): string {
  return `calc(var(--fluxis-radius, 0.75rem) * ${numerator} / ${denominator})`;
}
