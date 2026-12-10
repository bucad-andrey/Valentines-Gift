import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSpotifyEmbed,
  extractYouTubeId,
  formatWhen,
  getCountdownLabel,
  getInvitationConfig,
  getInvitationReadiness,
  MAX_LOCATION_IMAGE_BYTES,
  parseSoundtrackUrl,
  resolveInitialInvitationType,
  validateLocationImageFile,
} from "../src/features/invitation/invitationUtils.js";

test("extracts IDs from supported YouTube links", () => {
  const id = "aBc_12-defG";
  for (const url of [
    "https://youtu.be/" + id + "?t=52",
    "https://youtube.com/watch?v=" + id,
    "https://m.youtube.com/watch?feature=share&v=" + id,
    "https://www.youtube.com/shorts/" + id,
    "https://www.youtube.com/embed/" + id,
  ]) assert.equal(extractYouTubeId(url), id);

  for (const url of [
    "not a URL", "https://youtu.be/", "https://youtube.com/watch?v=a%2Fb",
    "https://youtube.com.example/watch?v=fake", "ftp://youtube.com/watch?v=fake",
  ]) assert.equal(extractYouTubeId(url), null);
});

test("builds Spotify embeds for each supported resource and localized links", () => {
  for (const type of ["track", "album", "playlist", "episode"]) {
    const url = "https://open.spotify.com/intl-en/" + type + "/Example123?si=synthetic";
    const embed = "https://open.spotify.com/embed/" + type + "/Example123?utm_source=generator";
    assert.equal(buildSpotifyEmbed(url), embed);
    assert.equal(buildSpotifyEmbed(url, { autoplay: true }), embed + "&autoplay=1");
  }
  assert.equal(buildSpotifyEmbed("https://open.spotify.com/artist/abc"), null);
  assert.equal(buildSpotifyEmbed("https://open.spotify.com.example/track/abc"), null);
});

test("parses embed autoplay, web links, invalid URLs, and empty input", () => {
  const youtube = "https://youtu.be/aBc_12-defG";
  const spotify = "https://open.spotify.com/track/Example123";
  assert.deepEqual(parseSoundtrackUrl(youtube), {
    kind: "youtube", embedUrl: "https://www.youtube.com/embed/aBc_12-defG?playsinline=1&rel=0",
    openUrl: youtube, badgeLabel: "▶️ YouTube detected", helperLabel: "▶️ YouTube Embed Ready",
  });
  assert.equal(parseSoundtrackUrl(youtube, { autoplay: true }).embedUrl,
    "https://www.youtube.com/embed/aBc_12-defG?autoplay=1&playsinline=1&rel=0");
  assert.equal(parseSoundtrackUrl(spotify).kind, "spotify");
  assert.equal(parseSoundtrackUrl(spotify).embedUrl, buildSpotifyEmbed(spotify));
  assert.equal(parseSoundtrackUrl(spotify, { autoplay: true }).embedUrl,
    buildSpotifyEmbed(spotify, { autoplay: true }));
  assert.deepEqual(parseSoundtrackUrl(" https://example.com/song "), {
    kind: "link", embedUrl: null, openUrl: "https://example.com/song",
    badgeLabel: "🔗 Web link", helperLabel: "Opens in a new tab.",
  });
  for (const url of ["broken", "javascript:alert(1)", "https://name:secret@example.com/song"]) {
    const parsed = parseSoundtrackUrl(url);
    assert.equal(parsed.kind, "invalid");
    assert.equal(parsed.openUrl, null);
    assert.equal(parsed.embedUrl, null);
  }
  assert.equal(parseSoundtrackUrl("  ").kind, "empty");
});

test("selects occasion presets and preserves legacy and custom types", () => {
  assert.deepEqual(getInvitationConfig("date").presets.map(({ value }) => value), [
    "Arcade & Boba", "Spontaneous Road Trip", "Cook Together", "Mystery Date", "custom",
  ]);
  assert.deepEqual(getInvitationConfig("birthday").presets.map(({ value }) => value), [
    "Karaoke & Treats", "Adventure Day Trip", "Rooftop Hangout", "Mystery Celebration", "custom",
  ]);
  assert.notDeepEqual(getInvitationConfig("date").noteStarters, getInvitationConfig("birthday").noteStarters);
  assert.equal(getInvitationConfig("date").dressCodes.length, 5);
  assert.deepEqual(resolveInitialInvitationType(" ARCADE & boba ", "date"), {
    invitationType: "Arcade & Boba", customType: "",
  });
  for (const type of ["movie night", "coffee", "surprise", "Sunrise picnic", "custom", "Arcade & Boba"]) {
    assert.deepEqual(resolveInitialInvitationType(type, "birthday"), {
      invitationType: "custom", customType: type,
    });
  }
  assert.deepEqual(resolveInitialInvitationType("", "date"), { invitationType: "", customType: "" });
});

test("formats local date-times and counts calendar days for future dates", () => {
  assert.equal(formatWhen(""), "");
  assert.equal(formatWhen("ask me later"), "ask me later");
  assert.match(formatWhen("2026-12-14T18:30"), /2026/);
  const now = new Date("2026-12-10T23:30").getTime();
  assert.equal(getCountdownLabel("2026-12-10T23:45", now), "✨ Today!");
  assert.equal(getCountdownLabel("2026-12-11T00:15", now), "⏳ Tomorrow!");
  assert.equal(getCountdownLabel("2026-12-14T18:30", now), "⏳ In 4 days");
  for (const when of ["", "invalid", "2026-12-10T23:30", "2026-12-10T15:30"]) {
    assert.equal(getCountdownLabel(when, now), "");
  }
});

test("validates location image media types and the 5 MB limit", () => {
  for (const type of ["image/png", "image/jpeg", "image/webp", "image/gif"]) {
    assert.equal(validateLocationImageFile({ type, size: MAX_LOCATION_IMAGE_BYTES }), "");
  }
  assert.match(validateLocationImageFile({ type: "image/svg+xml", size: 100 }), /PNG, JPEG, WebP, or GIF/);
  assert.match(validateLocationImageFile({ type: "image/png", size: MAX_LOCATION_IMAGE_BYTES + 1 }), /5 MB/);
  assert.match(validateLocationImageFile({ type: "image/png", size: 0 }), /empty/);
});

test("readiness requires four essentials and a photo in the selected slot", () => {
  const complete = {
    finalInvitationType: "Arcade & Boba", when: "2026-12-14T18:30", selectedWhereIndex: 2,
    whereImagePreviews: [null, null, "/photo.png"], message: "I know a spot!",
  };
  assert.deepEqual(getInvitationReadiness(complete), {
    readyCount: 4, totalRequired: 4, isComplete: true, missingKeys: [],
  });
  for (const selectedWhereIndex of [null, 0, 1, 3, "2"]) {
    assert.deepEqual(getInvitationReadiness({ ...complete, selectedWhereIndex }).missingKeys, ["where"]);
  }
  assert.deepEqual(getInvitationReadiness({
    ...complete, finalInvitationType: " ", when: "later", message: " ",
    whereImagePreviews: [], whereImageFiles: [null, null, { name: "photo.png" }],
  }), {
    readyCount: 1, totalRequired: 4, isComplete: false, missingKeys: ["invitationType", "when", "message"],
  });
});
