// Plan the same shelves that Atlas.add will paint, before creating
// a canvas. Both a character and a custom set of props use this.
export const cell = (w: number, h: number, pad: number): [number, number] => [
  Math.ceil(w + 2 * pad) + 2,
  Math.ceil(h + 2 * pad) + 2,
];

/** The longest prefix that fits, preferring the smallest sheet.
 * A new row always starts after the tallest item on the last row. */
export function sheet(
  sizes: readonly (readonly [number, number])[],
  width: number,
  height: number,
  { start = 0, min = 1, step = 1 }: { start?: number; min?: number; step?: number } = {}
) {
  let count = 0,
    w = 0,
    h = 0;
  const align = (n: number) => Math.ceil(n / step) * step;
  // Skipping to the next overflowing row keeps the search small.
  // The cast also snaps both dimensions to a 16-unit grid.
  for (let limit = align(Math.max(min, sizes[start]?.[0] ?? 1)); limit <= width; ) {
    let x = 0,
      y = 0,
      row = 0,
      right = min,
      next = Infinity,
      i = start;
    for (; i < sizes.length; i++) {
      const [a, b] = sizes[i]!;
      if (x + a > limit) {
        next = Math.min(next, x + a);
        if (a > limit) {
          next = Math.min(next, a);
          break;
        }
        x = 0;
        y += row;
        row = 0;
      }
      if (align(y + b) > height) break;
      x += a;
      row = Math.max(row, b);
      right = Math.max(right, x);
    }
    const u = align(right),
      v = align(y + row);
    if (i - start > count || (i - start === count && u * v < w * h)) {
      count = i - start;
      w = u;
      h = v;
    }
    limit = align(next);
  }
  return { w, h, count };
}
