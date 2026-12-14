export const GOAL = 5;
export const ROUND_MS = 30000;
export const TRAVEL_MS = 4200;
export const LANES = 4;

export function newRound() {
  return {
    status: "playing", score: 0, lives: 3, elapsed: 0,
    nextSpawn: 320, serial: 1,
    items: [{ id: 1, lane: 1, born: -740, bomb: false, slot: 0.3 }],
  };
}

// All times are active play time, excluding pauses.
export function advanceRound(round, elapsed, random = Math.random) {
  if (round.status !== "playing") return round;
  if (elapsed >= ROUND_MS) {
    return { ...round, elapsed: ROUND_MS, status: "timeout", items: [] };
  }
  const items = round.items.filter(item => elapsed - item.born < TRAVEL_MS);
  const next = { ...round, elapsed, items };
  if (elapsed < round.nextSpawn) return next;

  const free = Array.from({ length: LANES }, (_, i) => i)
    .filter(lane => !items.some(item => item.lane === lane));
  if (free.length) {
    next.serial++;
    items.push({
      id: next.serial,
      lane: free[Math.floor(random() * free.length)],
      born: elapsed,
      bomb: round.serial % 3 !== 0 && random() < 0.3,
      slot: random(),
    });
    next.nextSpawn = elapsed + 900 - Math.min(elapsed / 200, 140);
  }
  return next;
}

export function catchItem(round, id) {
  const item = round.items.find(item => item.id === id);
  if (!item || round.status !== "playing") return round;
  const lives = round.lives - (item.bomb ? 1 : 0);
  const score = round.score + (item.bomb ? 0 : 1);
  const status = !lives ? "empty" : score >= GOAL ? "won" : "playing";
  return {
    ...round, lives, score, status,
    items: status === "playing" ? round.items.filter(i => i.id !== id) : [],
  };
}
