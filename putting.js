// All shot coordinates use the 500 by 230 viewBox of the green.
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export function aimAt(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return {
    angle: Math.round(Math.atan2(dy, dx) * 180 / Math.PI),
    power: clamp(Math.round(Math.hypot(dx, dy) / 5), 1, 100),
  };
}

export function putt(from, hole, { angle, power }) {
  const radians = angle * Math.PI / 180;
  const x = from.x + Math.cos(radians) * power * 5;
  const y = from.y + Math.sin(radians) * power * 5;
  if (Math.hypot(x - hole.x, y - hole.y) < 14) return { ...hole, sunk: true };
  return { x: clamp(x, 14, 486), y: clamp(y, 14, 216), sunk: false };
}
