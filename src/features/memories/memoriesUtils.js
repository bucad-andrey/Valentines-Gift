export const MEMORY_CARD_COUNT = 6;
export const MAX_STORY_CHARS = 240;
export const STORY_WARN_THRESHOLD = 215;
export const MAX_MEMORY_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MEMORY_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export function sortLoveCards(cards) {
  const indexOf = ({ id }) => Number(/^card-(\d+)$/.exec(id)?.[1] ?? Infinity);
  return [...cards].sort((first, second) => indexOf(first) - indexOf(second));
}

export function validateMemoryImageFile(file) {
  if (!ALLOWED_MEMORY_IMAGE_TYPES.includes(file?.type)) {
    return { valid: false, error: "Choose a PNG, JPG, WebP, or GIF image." };
  }
  if (file.size > MAX_MEMORY_IMAGE_BYTES) {
    const size = (file.size / (1024 * 1024)).toFixed(2);
    const displaySize = size === "5.00" ? "just over 5 MB" : `${size} MB`;
    return { valid: false, error: `This photo is ${displaySize}. Choose one that’s 5 MB or smaller.` };
  }
  return { valid: true, error: null };
}

export function getMemoryCardStatus({ imageUrl, localPreview, message }) {
  const hasImage = Boolean(localPreview || imageUrl);
  const hasStory = Boolean(message?.trim());
  let key = "empty";
  let label = "Empty";

  if (hasImage && hasStory) {
    key = "ready";
    label = "Ready ✓";
  } else if (hasImage) {
    key = "photo";
    label = "Photo only";
  } else if (hasStory) {
    key = "story";
    label = "Story only";
  }

  return { key, label, hasImage, hasStory };
}

export function getMemoriesProgress(cards) {
  let filledCount = 0;
  let completeCount = 0;
  let dirtyCount = 0;

  for (const card of cards) {
    const { hasImage, hasStory } = getMemoryCardStatus(card);
    if (hasImage || hasStory) filledCount++;
    if (hasImage && hasStory) completeCount++;
    if (card.dirty) dirtyCount++;
  }

  return {
    totalSlots: MEMORY_CARD_COUNT,
    filledCount,
    completeCount,
    dirtyCount,
    percent: Math.round(100 * filledCount / MEMORY_CARD_COUNT),
  };
}

export function getMemoryStorySnippet(message, maxLen = 48) {
  const text = (message ?? "").trim().replace(/\s+/g, " ");
  const characters = Array.from(text);
  if (maxLen <= 0) return "";
  return characters.length > maxLen
    ? `${characters.slice(0, maxLen - 1).join("").trimEnd()}…`
    : text;
}

export function getMemoryPrompts(occasion) {
  if (occasion === "birthday") {
    return {
      eyebrow: "🎂 Step 2 · Birthday Memories",
      title: "Birthday Photo Memories",
      mobileTitle: "Birthday Memories",
      subtitle: "Pair birthday photos with the stories and wishes you want them to keep.",
      receiverTitle: "Moments Worth Celebrating",
      receiverSubtitle: "Tap every keepsake card to flip it and uncover the story behind each photo.",
      starters: ["🎂 Best day ever...", "🥂 So grateful for...", "🎉 Wishing you...", "🎉", "💕"],
    };
  }

  return {
    eyebrow: "📸 Step 2 · Photo Memories",
    title: "Your Photo Memories",
    mobileTitle: "Photo Memories",
    subtitle: "Give favorite photos a place to live and tell the story behind each one.",
    receiverTitle: "Our Favorite Moments",
    receiverSubtitle: "Tap every keepsake card to flip it and uncover the story behind each photo.",
    starters: ["💕 I still remember...", "😄 Couldn't stop laughing", "✨ Favorite moment", "❤️", "✨"],
  };
}

export function insertStoryPrompt(currentText, insertText, selectionStart, selectionEnd, maxLen = MAX_STORY_CHARS) {
  const start = Math.max(0, Math.min(selectionStart ?? currentText.length, currentText.length));
  const end = Math.max(start, Math.min(selectionEnd ?? start, currentText.length));
  const available = Math.max(0, maxLen - (currentText.length - (end - start)));
  // Match the textarea’s UTF-16 limit while keeping each inserted code point intact.
  let insertion = "";
  for (const character of insertText) {
    if (insertion.length + character.length > available) break;
    insertion += character;
  }

  if (!insertion && insertText) return { nextText: currentText, nextCaret: end };

  return {
    nextText: currentText.slice(0, start) + insertion + currentText.slice(end),
    nextCaret: start + insertion.length,
  };
}
