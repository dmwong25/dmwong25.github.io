import assert from "node:assert/strict";
import { putt, aimAt } from "../putting.js";

const tee = { x: 70, y: 175 };
const hole = { x: 423, y: 75 };
const short = putt(tee, hole, { angle: 0, power: 30 });
assert(!short.sunk && short.x > tee.x && short.x < hole.x);
assert.equal(short.y, tee.y);
for (const point of [tee, short, {x: 440, y: 38}, {x: 418, y: 95}]) {
  const shot = putt(point, hole, aimAt(point, hole));
  assert(shot.sunk, "A carefully aimed shot reaches the cup from either side");
  assert.equal(shot.x, hole.x);
  assert.equal(shot.y, hole.y);
}
const long = putt(tee, hole, { ...aimAt(tee, hole), power: 100 });
assert(!long.sunk && long.x > hole.x, "An overhit putt rolls beyond the cup");
for (let angle = -180; angle <= 180; angle += 5) {
  const shot = putt(tee, hole, { angle, power: 100 });
  assert(shot.x >= 14 && shot.x <= 486 && shot.y >= 14 && shot.y <= 216);
}
console.log("Passed putting distance, aim, overshoot and green boundaries.");
