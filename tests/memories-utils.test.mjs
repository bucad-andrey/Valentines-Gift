import assert from "node:assert/strict";
import test from "node:test";
import {
  ALLOWED_MEMORY_IMAGE_TYPES,
  MAX_MEMORY_IMAGE_BYTES,
  MAX_STORY_CHARS,
  STORY_WARN_THRESHOLD,
  getMemoriesProgress,
  getMemoryCardStatus,
  getMemoryPrompts,
  getMemoryStorySnippet,
  insertStoryPrompt,
  sortLoveCards,
  validateMemoryImageFile,
} from "../src/features/memories/memoriesUtils.js";

test("sortLoveCards sorts numeric slot IDs without changing the source array", () => {
  const cards = ["card-10", "card-2", "card-0", "card-5", "legacy"].map((id) => ({ id }));

  assert.deepEqual(sortLoveCards(cards).map(({ id }) => id), ["card-0", "card-2", "card-5", "card-10", "legacy"]);
  assert.equal(cards[0].id, "card-10");
});

test("validateMemoryImageFile accepts supported types up to and including 5 MB", () => {
  assert.deepEqual(ALLOWED_MEMORY_IMAGE_TYPES, ["image/png", "image/jpeg", "image/webp", "image/gif"]);
  for (const type of ALLOWED_MEMORY_IMAGE_TYPES) {
    assert.deepEqual(validateMemoryImageFile({ type, size: MAX_MEMORY_IMAGE_BYTES }), { valid: true, error: null });
  }
});

test("validateMemoryImageFile explains invalid types and oversized photos", () => {
  assert.deepEqual(validateMemoryImageFile({ type: "image/svg+xml", size: 100 }), {
    valid: false,
    error: "Choose a PNG, JPG, WebP, or GIF image.",
  });
  const oversized = validateMemoryImageFile({ type: "image/jpeg", size: MAX_MEMORY_IMAGE_BYTES + 512 * 1024 });
  assert.equal(oversized.valid, false);
  assert.match(oversized.error, /5\.50 MB.*5 MB/);
  assert.match(validateMemoryImageFile({ type: "image/png", size: MAX_MEMORY_IMAGE_BYTES + 1 }).error, /just over 5 MB/);
  assert.equal(validateMemoryImageFile(null).valid, false);
});

test("getMemoryCardStatus distinguishes empty, photo, story, and complete cards", () => {
  assert.deepEqual(getMemoryCardStatus({ message: " \n " }), { key: "empty", label: "Empty", hasImage: false, hasStory: false });
  assert.deepEqual(getMemoryCardStatus({ localPreview: "blob:sample" }), { key: "photo", label: "Photo only", hasImage: true, hasStory: false });
  assert.deepEqual(getMemoryCardStatus({ message: "A story" }), { key: "story", label: "Story only", hasImage: false, hasStory: true });
  assert.deepEqual(getMemoryCardStatus({ imageUrl: "/photo.png", message: "A story" }), { key: "ready", label: "Ready ✓", hasImage: true, hasStory: true });
});

test("getMemoriesProgress counts occupied, complete and edited slots across six memories", () => {
  const cards = [
    { imageUrl: "/photo.png", message: "Complete" },
    { localPreview: "blob:sample", dirty: true },
    { message: "Story only", dirty: true },
    { message: "" },
  ];
  assert.deepEqual(getMemoriesProgress(cards), { totalSlots: 6, filledCount: 3, completeCount: 1, dirtyCount: 2, percent: 50 });
  assert.equal(getMemoriesProgress([]).percent, 0);
});

test("getMemoryStorySnippet normalizes whitespace and protects code points at the cutoff", () => {
  assert.equal(getMemoryStorySnippet("  One\n small\t memory  "), "One small memory");
  assert.equal(getMemoryStorySnippet("Photo 💕 here", 8), "Photo 💕…");
  assert.equal(getMemoryStorySnippet("long".repeat(20)).length, 48);
  assert.equal(getMemoryStorySnippet("  "), "");
});

test("getMemoryPrompts provides occasion-specific labels and starter chips", () => {
  const date = getMemoryPrompts("date");
  const birthday = getMemoryPrompts("birthday");
  assert.equal(date.title, "Your Photo Memories");
  assert.equal(date.receiverTitle, "Our Favorite Moments");
  assert.deepEqual(date.starters, ["💕 I still remember...", "😄 Couldn't stop laughing", "✨ Favorite moment", "❤️", "✨"]);
  assert.equal(birthday.title, "Birthday Photo Memories");
  assert.equal(birthday.receiverTitle, "Moments Worth Celebrating");
  assert.deepEqual(birthday.starters, ["🎂 Best day ever...", "🥂 So grateful for...", "🎉 Wishing you...", "🎉", "💕"]);
  assert.deepEqual(getMemoryPrompts(), date);
});

test("insertStoryPrompt inserts at the caret, replaces selections, and returns the new caret", () => {
  assert.deepEqual(insertStoryPrompt("Hi there", "💕 ", 3, 3), { nextText: "Hi 💕 there", nextCaret: 6 });
  assert.deepEqual(insertStoryPrompt("Hi there", "friend", 3, 8), { nextText: "Hi friend", nextCaret: 9 });
  assert.deepEqual(insertStoryPrompt("Hi", "!"), { nextText: "Hi!", nextCaret: 3 });
});

test("insertStoryPrompt clamps additions without cutting the remaining story or splitting an emoji", () => {
  assert.equal(MAX_STORY_CHARS, 240);
  assert.equal(STORY_WARN_THRESHOLD, 215);
  assert.deepEqual(insertStoryPrompt("1234", "ABC", 2, 2, 6), { nextText: "12AB34", nextCaret: 4 });
  assert.deepEqual(insertStoryPrompt("1234", "💕", 2, 2, 5), { nextText: "1234", nextCaret: 2 });
  assert.deepEqual(insertStoryPrompt("1234", "💕", 2, 3, 4), { nextText: "1234", nextCaret: 3 });
  const legacyStory = "a".repeat(250);
  assert.deepEqual(insertStoryPrompt(legacyStory, "more", 120, 120), { nextText: legacyStory, nextCaret: 120 });
});
