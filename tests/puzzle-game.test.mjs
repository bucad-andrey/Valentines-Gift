import assert from "node:assert/strict";
import test from "node:test";
import { dropTarget, photoBounds, placement, shufflePieces, TOTAL } from "../src/features/games/puzzleGameUtils.js";

test("the tray is a shuffled permutation even if random would leave it solved", () => {
  const solved = Array.from({ length: 9 }, (_, i) => i);
  for (const sample of [0, 0.17, 0.5, 0.999]) {
    const order = shufflePieces(() => sample);
    assert.notDeepEqual(order, solved);
    assert.deepEqual([...order].sort(), solved);
  }
});

test("snap distance scales with the board and rejects drops far outside", () => {
  for (const size of [48, 82.5, 130]) {
    const board = { left: 30, top: 88, width: size * 3, height: size * 3 };
    const target = (x, y) => dropTarget(board, 30 + size * x, 88 + size * y);
    assert.equal(target(0.5, 0.5), 0);
    assert.equal(target(1.5, 1.5), 4);
    assert.equal(target(2.5, 2.5), 8);
    assert.equal(target(-0.1, 0.5), 0);
    assert.equal(target(3.2, 2.5), null);
    assert.equal(target(1, 1), null);
  }
});

test("ignore cancelled, occupied and duplicate placements and complete on the ninth match", () => {
  const placed = new Set([3]);
  assert.equal(placement(placed, 1, null), "ignore");
  assert.equal(placement(placed, null, 1), "ignore");
  assert.equal(placement(placed, 1, 3), "ignore");
  assert.equal(placement(placed, 3, 3), "ignore");
  assert.equal(placement(placed, 1, 2), "wrong");
  assert.equal(placed.size, 1);
  for (const id of [4, 2, 0, 5, 1, 6, 8, 7]) {
    assert.equal(placement(placed, id, id), id === 7 ? "complete" : "correct");
    placed.add(id);
  }
  assert.equal(placed.size, TOTAL);
  assert.equal(placement(placed, 7, 7), "ignore");
});

test("square, portrait and landscape photos stay centered without cropping", () => {
  assert.deepEqual(photoBounds(300, 300, 600), { left: 0, top: 0, width: 600, height: 600 });
  assert.deepEqual(photoBounds(300, 600, 600), { left: 150, top: 0, width: 300, height: 600 });
  assert.deepEqual(photoBounds(600, 300, 600), { left: 0, top: 150, width: 600, height: 300 });
});
