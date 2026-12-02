export const OCCASIONS = {
  date: {
    id: "date",
    emoji: "💌",
    label: "Ask for a Date",
    shortLabel: "Date",
    navInviteLabel: "Invitation",
    heroTitle: (name) => `Hey ${name}, ready to sweep them off their feet? 💕`,
    heroSubtitle:
      "Assemble your letter, favorite memories, and date invitation at your own pace. Finish all 3 essentials to unlock your private link.",
    onboardingDesc:
      "Craft a romantic letter, share favorite photo memories, add playful mini-games, and send a charming date invitation.",
    onboardingTags: ["Love Letter", "Memories", "Date Invite"],
    letterTitle: "Love Letter",
    invitationTitle: "Date Invitation",
    invitationDesc:
      "Set the date vibe, location photos, dress code, soundtrack, and RSVP.",
    invitationAction: "Set Up Invite",
    revealStageLabel: "7 · Date Reveal",
    editorHeading: "The Invitation",
    editorSubtitle:
      "Save the final details—then preview it like your partner will see it.",
    editorTypeLabel: "Invitation Type",
  },
  birthday: {
    id: "birthday",
    emoji: "🎂",
    label: "Birthday Greeting",
    shortLabel: "Birthday",
    navInviteLabel: "Birthday",
    heroTitle: (name) =>
      `Hey ${name}, let's make their birthday unforgettable 🎂`,
    heroSubtitle:
      "Craft a heartfelt birthday letter, photo memories, and a special birthday surprise — then share your private link.",
    onboardingDesc:
      "Celebrate their special day with a heartfelt birthday letter, cherished snapshots, mini-games, and a warm birthday surprise.",
    onboardingTags: ["Birthday Letter", "Memories", "Birthday Surprise"],
    letterTitle: "Birthday Letter",
    invitationTitle: "Birthday Surprise",
    invitationDesc:
      "Add celebration details, favorite song, photos, and your birthday message.",
    invitationAction: "Create Surprise",
    revealStageLabel: "7 · Birthday Reveal",
    editorHeading: "Birthday Surprise",
    editorSubtitle:
      "Save the birthday celebration details—then preview how your recipient will see it.",
    editorTypeLabel: "Celebration Type",
  },
};

export function normalizeOccasion(value) {
  if (value === "date" || value === "birthday") {
    return value;
  }
  return null;
}

export function getOccasionConfig(occasion) {
  return OCCASIONS[normalizeOccasion(occasion) || "date"];
}

export function resolveDisplayName(profile, user) {
  const fromProfile =
    typeof profile?.username === "string" ? profile.username.trim() : "";
  if (fromProfile) return fromProfile;

  const fromAuth =
    typeof user?.displayName === "string" ? user.displayName.trim() : "";
  if (fromAuth) return fromAuth.split(/\s+/)[0];

  const fromEmail =
    typeof user?.email === "string" ? user.email.split("@")[0]?.trim() : "";
  if (fromEmail) return fromEmail;

  return "Romantic One";
}

export function computeGiftProgress({
  hasLetter = false,
  memoryCount = 0,
  hasInvitation = false,
  hasPuzzle = false,
} = {}) {
  const hasMemories = Number(memoryCount) > 0;
  const checks = [Boolean(hasLetter), hasMemories, Boolean(hasInvitation)];
  const readyCount = checks.filter(Boolean).length;
  const totalRequired = 3;
  const percent = Math.round((readyCount / totalRequired) * 100);
  const isShareReady = readyCount === totalRequired;

  let nextRoute = "/generateUrl";
  let nextStepKey = "share";

  if (!hasLetter) {
    nextRoute = "/letter";
    nextStepKey = "letter";
  } else if (!hasMemories) {
    nextRoute = "/memories";
    nextStepKey = "memories";
  } else if (!hasInvitation) {
    nextRoute = "/invitation";
    nextStepKey = "invitation";
  }

  return {
    readyCount,
    totalRequired,
    percent,
    isShareReady,
    remainingCount: totalRequired - readyCount,
    hasLetter: Boolean(hasLetter),
    hasMemories,
    memoryCount: Math.max(0, Number(memoryCount) || 0),
    hasInvitation: Boolean(hasInvitation),
    hasPuzzle: Boolean(hasPuzzle),
    nextRoute,
    nextStepKey,
  };
}
