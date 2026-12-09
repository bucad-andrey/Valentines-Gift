import assert from "node:assert/strict";
import test from "node:test";
import {
  CHARS_PER_PAGE, MAX_PAGES, NEAR_LIMIT_THRESHOLD, getLetterPrompts, getLetterStats,
  insertTextAtSelection, isNearPageLimit, shouldTriggerTypingReaction, splitEditableLetter, splitText,
} from "../src/features/letter/letterUtils.js";

test("an empty letter still has an editable page", () => {
  assert.deepEqual(splitText("", 300), [""]);
});

test("sender pagination preserves line breaks and text across page boundaries", () => {
  const firstPage = `${"a".repeat(298)}\n `;
  const secondPage = "The rest of the letter.";

  assert.deepEqual(splitText(firstPage, 300), [firstPage]);
  assert.deepEqual(splitText(firstPage + secondPage, 300), [firstPage, secondPage]);
});

test("editable sheets keep emoji code points and all pages of a longer saved letter", () => {
  const first = "a".repeat(299);
  const text = first + "💕" + "b".repeat(1850);
  const pages = splitEditableLetter(text);
  assert.equal(pages[0], first);
  assert.ok(pages[1].startsWith("💕"));
  assert.ok(pages.length > MAX_PAGES);
  assert.ok(pages.every((page) => page.length <= CHARS_PER_PAGE));
  assert.equal(pages.join(""), text);
});

test("letter stats count words across line breaks and estimate the reveal", () => {
  assert.deepEqual(getLetterStats(""), { charCount: 0, wordCount: 0, estimatedRevealSeconds: 0 });
  const sample = " Dear you,\nI miss your laugh. ";
  assert.deepEqual(getLetterStats(sample), {
    charCount: sample.length, wordCount: 6, estimatedRevealSeconds: 2,
  });
  assert.equal(getLetterStats("a".repeat(CHARS_PER_PAGE)).estimatedRevealSeconds, 18);
});

test("the writing limit warns at 265 characters on a 300-character sheet", () => {
  assert.equal(CHARS_PER_PAGE, 300);
  assert.equal(NEAR_LIMIT_THRESHOLD, 265);
  assert.equal(MAX_PAGES, 6);
  assert.equal(isNearPageLimit("a".repeat(264)), false);
  assert.equal(isNearPageLimit("a".repeat(265)), true);
  assert.equal(isNearPageLimit("a".repeat(300)), true);
  assert.equal(isNearPageLimit("abcd", 5, 6), false);
  assert.equal(isNearPageLimit("abcde", 5, 6), true);
});

test("chips replace selections, preserve the rest of the page, and fit capacity", () => {
  assert.deepEqual(insertTextAtSelection("Dear you", "love", 5, 8), { nextText: "Dear love", nextCaret: 9 });
  assert.deepEqual(insertTextAtSelection("abYZ", "1234", 2, 2, 6), { nextText: "ab12YZ", nextCaret: 4 });
  assert.deepEqual(insertTextAtSelection("ab", "💕", 1, 1, 3), { nextText: "ab", nextCaret: 1 });
  assert.deepEqual(insertTextAtSelection("ab", "💕", 1, 1, 4), { nextText: "a💕b", nextCaret: 3 });
  assert.deepEqual(insertTextAtSelection("abc", "?", -1, 99), { nextText: "?", nextCaret: 1 });
});

test("starter phrases and warmth chips match each occasion", () => {
  const birthday = getLetterPrompts("birthday");
  const date = getLetterPrompts("date");
  assert.ok(birthday.starters.some((starter) => starter.includes("birthday")));
  assert.ok(date.starters.some((starter) => starter.includes("date")));
  assert.deepEqual(birthday.warmth, ["🎉", "✨", "💕"]);
  assert.deepEqual(date.warmth, ["❤️", "✨", "🌸"]);
  assert.deepEqual(getLetterPrompts(undefined), date);
});

test("typing reacts to inserted punctuation or twelve additions, including in the middle of a page", () => {
  assert.deepEqual(shouldTriggerTypingReaction("Dear you", "Dear! you", 0), { trigger: true, symbol: "✨", nextCount: 0 });
  assert.deepEqual(shouldTriggerTypingReaction("Hi", "Hi?", 0), { trigger: true, symbol: "💕", nextCount: 0 });
  assert.deepEqual(shouldTriggerTypingReaction("Hi", "Hi\n", 0), { trigger: true, symbol: "🌸", nextCount: 0 });
  assert.deepEqual(shouldTriggerTypingReaction("a", "ab", 11), { trigger: true, symbol: "✨", nextCount: 0 });
  assert.deepEqual(shouldTriggerTypingReaction("Hey!", "Hey", 7), { trigger: false, symbol: null, nextCount: 7 });
  assert.deepEqual(shouldTriggerTypingReaction("Hey!", "Hey there!", 0), { trigger: false, symbol: null, nextCount: 6 });
});
