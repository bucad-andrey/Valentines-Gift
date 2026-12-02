import assert from "node:assert/strict";
import test from "node:test";
import {
  computeGiftProgress,
  getOccasionConfig,
  normalizeOccasion,
  resolveDisplayName,
} from "../src/features/home/studioUtils.js";

test("normalizeOccasion accepts date/birthday and rejects unknown values", () => {
  assert.equal(normalizeOccasion("date"), "date");
  assert.equal(normalizeOccasion("birthday"), "birthday");
  assert.equal(normalizeOccasion("anniversary"), null);
  assert.equal(normalizeOccasion(undefined), null);
});

test("getOccasionConfig tailors labels for date and birthday modes", () => {
  const dateCfg = getOccasionConfig("date");
  const bdayCfg = getOccasionConfig("birthday");

  assert.equal(dateCfg.navInviteLabel, "Invitation");
  assert.equal(bdayCfg.navInviteLabel, "Birthday");
  assert.match(bdayCfg.heroTitle("Andrey"), /birthday/i);
  assert.match(dateCfg.heroTitle("Andrey"), /Andrey/);
});

test("resolveDisplayName prefers profile username, then auth displayName, then email prefix", () => {
  assert.equal(
    resolveDisplayName(
      { username: "Andrey" },
      { displayName: "Other Name", email: "other@example.com" }
    ),
    "Andrey"
  );
  assert.equal(
    resolveDisplayName(null, { displayName: "Maria Cruz", email: "m@example.com" }),
    "Maria"
  );
  assert.equal(resolveDisplayName(null, { email: "sweetheart@example.com" }), "sweetheart");
  assert.equal(resolveDisplayName(null, null), "Romantic One");
});

test("computeGiftProgress calculates percentage and next step accurately", () => {
  const empty = computeGiftProgress({});
  assert.equal(empty.readyCount, 0);
  assert.equal(empty.percent, 0);
  assert.equal(empty.nextRoute, "/letter");
  assert.equal(empty.isShareReady, false);

  const partial = computeGiftProgress({
    hasLetter: true,
    memoryCount: 3,
    hasInvitation: false,
  });
  assert.equal(partial.readyCount, 2);
  assert.equal(partial.percent, 67);
  assert.equal(partial.nextRoute, "/invitation");
  assert.equal(partial.remainingCount, 1);

  const ready = computeGiftProgress({
    hasLetter: true,
    memoryCount: 1,
    hasInvitation: true,
    hasPuzzle: true,
  });
  assert.equal(ready.readyCount, 3);
  assert.equal(ready.percent, 100);
  assert.equal(ready.nextRoute, "/generateUrl");
  assert.equal(ready.isShareReady, true);
});
