const CUSTOM = { value: "custom", label: "✨ Custom" };

const DRESS_CODES = [
  "🤍 Matchy Outfit",
  "🧸 Comfy & Cute",
  "👟 Ready to Walk",
  "🌹 Hint of Rose/Red",
  "✨ Dress to Impress",
];

const CONFIG = {
  date: {
    mobileTitle: "Date Invitation",
    title: "Plan Your Date Invitation",
    studioLabel: "🗓️ Step 3 · The Invitation",
    stageLabel: "🕹️ Step 7 of 7 · Your Special Invitation",
    rsvpHeading: "So… what do you say? 💌",
    presets: [
      { value: "Arcade & Boba", label: "🕹️ Arcade & Boba" },
      { value: "Spontaneous Road Trip", label: "🌊 Spontaneous Road Trip" },
      { value: "Cook Together", label: "🍳 Cook Together" },
      { value: "Mystery Date", label: "🎲 Mystery Date" },
      CUSTOM,
    ],
    noteStarters: [
      { label: "🕹️ Ready to lose at...", text: "Ready to lose at " },
      { label: "✨ My treat, just bring...", text: "My treat, just bring " },
      { label: "+ Sweet 💕", text: "I just want to spend a little more time with you. 💕" },
    ],
    dressCodes: DRESS_CODES,
  },
  birthday: {
    mobileTitle: "Birthday Surprise",
    title: "Plan Your Birthday Surprise",
    studioLabel: "🎂 Step 3 · Birthday Surprise",
    stageLabel: "🎉 Step 7 of 7 · Birthday Celebration",
    rsvpHeading: "Ready to celebrate with me? 🎂",
    presets: [
      { value: "Karaoke & Treats", label: "🎤 Karaoke & Treats" },
      { value: "Adventure Day Trip", label: "🎢 Adventure Day Trip" },
      { value: "Rooftop Hangout", label: "🍕 Rooftop Hangout" },
      { value: "Mystery Celebration", label: "🎉 Mystery Celebration" },
      CUSTOM,
    ],
    noteStarters: [
      { label: "🎂 Happy birthday!!", text: "Happy birthday!! " },
      { label: "🎉 Pick the playlist...", text: "Pick the playlist and I’ll bring " },
      { label: "+ Birthday 🎉", text: "Here’s to another year of making memories together. 🎉" },
    ],
    dressCodes: DRESS_CODES,
  },
};

export const LOCATION_SLOTS = [0, 1, 2];
export const MAX_LOCATION_IMAGE_BYTES = 5 * 1024 * 1024;
export const LOCATION_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export function getInvitationConfig(occasion) {
  return occasion === "birthday" ? CONFIG.birthday : CONFIG.date;
}

export function resolveInitialInvitationType(savedType, occasion) {
  const type = savedType?.trim();
  if (!type) return { invitationType: "", customType: "" };

  const preset = getInvitationConfig(occasion).presets.find(
    ({ value }) => value !== CUSTOM.value && value.toLowerCase() === type.toLowerCase()
  );
  return preset
    ? { invitationType: preset.value, customType: "" }
    : { invitationType: CUSTOM.value, customType: savedType };
}

function parseWebUrl(value) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

export function extractYouTubeId(value) {
  const url = parseWebUrl(value);
  if (!url) return null;

  const [, route, videoId] = url.pathname.split("/");
  let id;
  if (url.hostname === "youtu.be") {
    id = route;
  } else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
    if (route === "watch") id = url.searchParams.get("v");
    if (route === "shorts" || route === "embed") id = videoId;
  }

  return id && /^[\w-]+$/.test(id) ? id : null;
}

export function buildSpotifyEmbed(value, { autoplay = false } = {}) {
  const url = parseWebUrl(value);
  if (url?.hostname !== "open.spotify.com") return null;

  const match = url.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([a-z\d]+)\/?$/i);
  if (!match) return null;
  const [, type, id] = match;
  return `https://open.spotify.com/embed/${type.toLowerCase()}/${id}?utm_source=generator${autoplay ? "&autoplay=1" : ""}`;
}

export function parseSoundtrackUrl(value, { autoplay = false } = {}) {
  if (!value?.trim()) {
    return {
      kind: "empty", embedUrl: null, openUrl: null, badgeLabel: "",
      helperLabel: "Add a YouTube or Spotify link to play it in the invitation.",
    };
  }

  const url = parseWebUrl(value.trim());
  if (!url) {
    return {
      kind: "invalid", embedUrl: null, openUrl: null, badgeLabel: "⚠️ Invalid URL",
      helperLabel: "Enter a full URL starting with https:// or http://.",
    };
  }

  const openUrl = url.href;
  const youtubeId = extractYouTubeId(openUrl);
  if (youtubeId) {
    return {
      kind: "youtube",
      embedUrl: `https://www.youtube.com/embed/${youtubeId}?${autoplay ? "autoplay=1&" : ""}playsinline=1&rel=0`,
      openUrl, badgeLabel: "▶️ YouTube detected", helperLabel: "▶️ YouTube Embed Ready",
    };
  }

  const spotifyEmbed = buildSpotifyEmbed(openUrl, { autoplay });
  if (spotifyEmbed) {
    return {
      kind: "spotify", embedUrl: spotifyEmbed, openUrl,
      badgeLabel: "🎵 Spotify detected", helperLabel: "🎵 Spotify Embed Ready",
    };
  }

  return {
    kind: "link", embedUrl: null, openUrl, badgeLabel: "🔗 Web link",
    helperLabel: "Opens in a new tab.",
  };
}

export function formatWhen(when) {
  if (!when) return "";
  const date = new Date(when);
  if (Number.isNaN(date.getTime())) return when;
  return date.toLocaleString(undefined, {
    weekday: "short", month: "short", day: "numeric",
    year: "numeric", hour: "numeric", minute: "2-digit",
  });
}

function calendarDay(date) {
  const day = new Date(0);
  day.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  return day.getTime() / 86_400_000;
}

export function getCountdownLabel(when, now = Date.now()) {
  const target = new Date(when);
  if (!when || !(target.getTime() > now)) return "";

  const days = calendarDay(target) - calendarDay(new Date(now));
  if (days === 0) return "✨ Today!";
  if (days === 1) return "⏳ Tomorrow!";
  return `⏳ In ${days} days`;
}

export function validateLocationImageFile(file) {
  if (!file) return "";
  if (!LOCATION_IMAGE_TYPES.includes(file.type)) return "Choose a PNG, JPEG, WebP, or GIF image.";
  if (file.size > MAX_LOCATION_IMAGE_BYTES) return "Location photos must be 5 MB or smaller.";
  if (file.size === 0) return "This image is empty. Choose another photo.";
  return "";
}

export function getInvitationReadiness({
  finalInvitationType, when, selectedWhereIndex, whereImagePreviews, whereImageFiles, message,
}) {
  const ready = {
    invitationType: Boolean(finalInvitationType?.trim()),
    when: Boolean(when && !Number.isNaN(new Date(when).getTime())),
    where: LOCATION_SLOTS.includes(selectedWhereIndex) &&
      Boolean(whereImagePreviews?.[selectedWhereIndex] || whereImageFiles?.[selectedWhereIndex]),
    message: Boolean(message?.trim()),
  };
  const missingKeys = Object.keys(ready).filter((key) => !ready[key]);
  return {
    readyCount: 4 - missingKeys.length,
    totalRequired: 4,
    isComplete: missingKeys.length === 0,
    missingKeys,
  };
}
