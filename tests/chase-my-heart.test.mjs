import { test } from "node:test";
import assert from "node:assert/strict";
import { newRound, advanceRound, catchItem, ROUND_MS, TRAVEL_MS, GOAL } from "../src/features/games/chaseMyHeartUtils.js";
import { soundOffset } from "../src/features/games/chaseMyHeartAudio.js";

test("skip MP3 lead-in, preserving a short attack and checking both channels", () => {
  const buffer = {
    numberOfChannels: 2, sampleRate: 1000, length: 800,
    getChannelData: i => {
      const data = new Float32Array(800);
      data[i ? 560 : 580] = -0.1;
      return data;
    },
  };
  assert.ok(Math.abs(soundOffset(buffer) - 0.557) < 1e-6);
  buffer.getChannelData = () => new Float32Array([1]);
  assert.equal(soundOffset(buffer), 0);
});

test("guaranteed first heart, independent spawns, full travel and unique lanes", () => {
  let r = newRound();
  assert.equal(r.items[0].bomb, false);
  const expiry = r.items[0].born + TRAVEL_MS;
  for (let t = 0; t < expiry; t += 40) {
    r = advanceRound(r, t);
    assert.equal(new Set(r.items.map(i => i.lane)).size, r.items.length);
    assert.equal(r.items[0].id, 1);
  }
  assert.equal(r.items.length, 4);
  assert.ok(!advanceRound(r, expiry).items.some(i => i.id === 1));
  assert.equal(catchItem(r, 1).nextSpawn, r.nextSpawn);
});

test("each item counts once, win on fifth heart and never overwrite victory", () => {
  let r = newRound();
  for (let i = 1; i <= GOAL; i++) {
    const id = r.items[0].id;
    r = catchItem(r, id);
    assert.equal(catchItem(r, id), r);
    assert.equal(r.score, i);
    r = advanceRound(r, i * 1000, () => 0.9);
  }
  assert.equal(r.status, "won");
  assert.equal(advanceRound(r, ROUND_MS), r);
});

test("bomb depletion, pause, timeout and retry", () => {
  let r = newRound();
  for (let i = 1; i <= 4; i++) {
    r = advanceRound(r, i * 1000, () => 0);
    const bomb = r.items.find(i => i.bomb);
    if (bomb) r = catchItem(r, bomb.id);
  }
  assert.equal(r.status, "empty");
  assert.equal(r.lives, 0);
  const paused = { ...newRound(), status: "paused" };
  assert.equal(advanceRound(paused, ROUND_MS), paused);
  assert.equal(catchItem(paused, 1), paused);
  const retry = newRound();
  assert.equal(retry.lives, 3);
  assert.equal(advanceRound(retry, ROUND_MS - 1).status, "playing");
  const end = advanceRound(retry, ROUND_MS);
  assert.equal(end.status, "timeout");
  assert.equal(end.elapsed, ROUND_MS);
  assert.equal(catchItem(end, 1), end);
});
