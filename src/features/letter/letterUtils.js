export function splitText(text, max = 500) {
  const pages = [];

  for (let i = 0; i < text.length; i += max) {
    pages.push(text.slice(i, i + max));
  }

  return pages.length ? pages : [""];
}
export const CHARS_PER_PAGE = 300;
export const NEAR_LIMIT_THRESHOLD = 265;
export const MAX_PAGES = 6;
export const REVEAL_INTERVAL_MS = 60;

const PROMPTS = {
  date: {
    starters: ["One of my favorite memories with you is…", "You make me smile when…", "Would you like to go on a date with me?"],
    warmth: ["❤️", "✨", "🌸"],
  },
  birthday: {
    starters: ["Happy birthday! I hope today…", "One thing I admire about you is…", "My wish for you this year is…"],
    warmth: ["🎉", "✨", "💕"],
  },
};


export function getLetterStats(text) {
  return {
    charCount: text.length,
    wordCount: text.trim().split(/\s+/u).filter(Boolean).length,
    estimatedRevealSeconds: Math.ceil(text.length * REVEAL_INTERVAL_MS / 1000),
  };
}

export function splitEditableLetter(text) {
  const pages = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + CHARS_PER_PAGE, text.length);
    if (end < text.length && /[\uD800-\uDBFF]/u.test(text[end - 1]) && /[\uDC00-\uDFFF]/u.test(text[end])) end -= 1;
    pages.push(text.slice(start, end));
    start = end;
  }

  return pages.length ? pages : [""];
}

export function isNearPageLimit(pageText, max = CHARS_PER_PAGE, threshold = NEAR_LIMIT_THRESHOLD) {
  return pageText.length >= Math.min(max, threshold);
}

export function insertTextAtSelection(currentText, insertStr, selectionStart, selectionEnd, max = CHARS_PER_PAGE) {
  const start = Math.max(0, Math.min(selectionStart, currentText.length));
  const end = Math.max(start, Math.min(selectionEnd, currentText.length));
  const available = Math.max(0, max - (currentText.length - (end - start)));
  const inserted = insertStr.slice(0, available).replace(/[\uD800-\uDBFF]$/u, "");

  return {
    nextText: currentText.slice(0, start) + inserted + currentText.slice(end),
    nextCaret: start + inserted.length,
  };
}

export function getLetterPrompts(occasion) {
  return occasion === "birthday" ? PROMPTS.birthday : PROMPTS.date;
}

export function shouldTriggerTypingReaction(prevText, nextText, keystrokeCount) {
  let start = 0;
  while (start < prevText.length && prevText[start] === nextText[start]) start += 1;

  let prevEnd = prevText.length;
  let nextEnd = nextText.length;
  while (prevEnd > start && nextEnd > start && prevText[prevEnd - 1] === nextText[nextEnd - 1]) {
    prevEnd -= 1;
    nextEnd -= 1;
  }

  const added = nextText.slice(start, nextEnd);
  const count = keystrokeCount + Array.from(added).length;
  const punctuation = added.match(/[!?\n]/gu)?.at(-1);
  const trigger = Boolean(punctuation) || count >= 12;
  return {
    trigger,
    symbol: trigger ? ({ "!": "✨", "?": "💕", "\n": "🌸" }[punctuation] ?? "✨") : null,
    nextCount: trigger ? 0 : count,
  };
}
