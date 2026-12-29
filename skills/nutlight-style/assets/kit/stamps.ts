// Small pictures painted once and set down hundreds of times inside one painting. A wood is a few dozen trees and five
// thousand copies of them, and a copy costs the same however much is drawn in the tree: detail is nearly free here, new
// shapes are not. Copies land on whole texels, so they stay as sharp as the first.
import type { C2 } from './finish';

const matrix = (c: C2): DOMMatrix => CanvasRenderingContext2D.prototype.getTransform.call(c);
/** Texels for one unit of a painting, where its origin is now. */
export const densityOf = (c: C2) => { const m = matrix(c); return Math.hypot(m.a, m.b) || 1; };
/** Stamp number `i` with its origin at (x, y). `atop` keeps it to what is painted there already: a shadow. */
export interface Mark { i: number; x: number; y: number; atop?: boolean }
interface Cell { ox: number; oy: number; paint: (g: C2) => void; x: number; y: number; pw: number; ph: number; on?: HTMLCanvasElement }

/** A set of stamps for paintings of one density. `add` pictures and `put` them, in any order: those added since the last
 * `put` are painted together at the next one, on a sheet of their own. `done` frees them all. */
export class Stamps {
  private readonly cells: Cell[] = [];
  private printed = 0;
  constructor(readonly density: number) {}
  /** One more picture, w by h with its origin at (ox, oy) from the top left. Returns its number. */
  add(w: number, h: number, ox: number, oy: number, paint: (g: C2) => void): number {
    this.cells.push({ ox, oy, paint, x: 0, y: 0, pw: Math.ceil(w * this.density) + 2, ph: Math.ceil(h * this.density) + 2 });
    return this.cells.length - 1;
  }
  private print() {
    // Shelves, the tallest first, on a sheet about as wide as it is high.
    const s = this.density, order = this.cells.slice(this.printed).sort((a, b) => b.ph - a.ph), wide = Math.max(128, ...order.map((q) => q.pw), Math.ceil(Math.sqrt(order.reduce((n, q) => n + q.pw * q.ph, 0)) * 1.1));
    let x = 0, y = 0, shelf = 0;
    for (const q of order) {
      if (x + q.pw > wide) { x = 0; y += shelf; shelf = 0; }
      q.x = x; q.y = y; x += q.pw; shelf = Math.max(shelf, q.ph);
    }
    const cv = document.createElement('canvas');
    cv.width = wide; cv.height = Math.max(1, y + shelf);
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    for (const q of order) {
      q.on = cv;
      g.save();
      g.beginPath(); g.rect(q.x, q.y, q.pw, q.ph); g.clip();
      g.translate(q.x + 1, q.y + 1); g.scale(s, s); g.translate(q.ox, q.oy);
      q.paint(g);
      g.restore();
    }
    this.printed = this.cells.length;
  }
  /** Set pictures down on `c` in this order, each with its origin at its (x, y). */
  put(c: C2, marks: readonly Mark[]) {
    if (!marks.length) return;
    if (this.printed < this.cells.length) this.print();
    const m = matrix(c), s = this.density, near = (a: number, b: number) => Math.abs(a - b) < 1e-4 * s;
    c.save();
    if (near(m.a, s) && near(m.d, s) && near(m.b, 0) && near(m.c, 0)) {
      CanvasRenderingContext2D.prototype.setTransform.call(c, new DOMMatrix());
      c.imageSmoothingEnabled = false;
      for (const { i, x, y, atop } of marks) {
        const q = this.cells[i]!;
        c.globalCompositeOperation = atop ? 'source-atop' : 'source-over';
        c.drawImage(q.on!, q.x, q.y, q.pw, q.ph, Math.round(m.e + (x - q.ox) * s) - 1, Math.round(m.f + (y - q.oy) * s) - 1, q.pw, q.ph);
      }
      // Turned, sheared or at another size, a copy is resampled.
    } else for (const { i, x, y, atop } of marks) { const q = this.cells[i]!; c.globalCompositeOperation = atop ? 'source-atop' : 'source-over'; c.drawImage(q.on!, q.x, q.y, q.pw, q.ph, x - q.ox - 1 / s, y - q.oy - 1 / s, q.pw / s, q.ph / s); }
    c.restore();
  }
  done() { for (const q of this.cells) if (q.on) { q.on.width = q.on.height = 1; q.on = undefined; } this.cells.length = this.printed = 0; }
}
