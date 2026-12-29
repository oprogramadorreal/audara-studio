import * as N from '../../../src/nutlight';

import { R } from './paint';
const road = N.Path.through(
  [
    { x: 790, y: 441 },
    { x: 1034, y: 438 },
    { x: 1251, y: 444 },
    { x: 1455, y: 461 },
    { x: 1696, y: 453 },
    { x: 1902, y: 451 },
  ],
  false,
  48
);

export const wake = 5.67;
// The distance runs along the surface from the left. Decrease it to drive that way.
const place = (t: number) => 937 - 607 * N.sweep((t - wake - 0.25) / 2.521, 0.47);
export class Cart {
  rover = new N.Rover(R, road);
  ride = (t: number) => this.rover.ride(place, t);
  /** The lamp on its roof, where the signal lands. */
  beacon = (t: number) => {
    const [x, y] = this.ride(t).beacon;
    return { x, y };
  };
  draw(st: N.Stage, t: number) {
    this.rover.draw(st, this.ride(t), { lights: N.sweep((t - wake) / 0.12) });
  }
}
