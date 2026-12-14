# Verification

## Automated checks

```sh
npm ci
npm run check
```

The check runs `npm run lint`, `npm test`, and `npm run build` in that order. Run any of these individually while iterating. The tests cover sender letter pagination (`src/features/letter/letterUtils.js`) and exact filename casing for static `public/` assets. The build verifies the app’s import graph, splits route and vendor chunks, and produces `dist/`. GitHub Actions runs the same check on a clean Linux checkout without cloud settings. Lint and build should exit cleanly with zero warnings.

## Browser smoke tests

Run `npm run dev:smoke` and use the loopback URL printed by Vite. This server uses synthetic Firebase configuration, skips Analytics, and ignores local environment files. Start with a fresh browser profile or private window so local drafts and auth state are isolated. The app can still request external resources such as Google Fonts and the puzzle’s fallback sample picture. Sign-in and data operations require the integration setup below.

| Open | Verify |
| --- | --- |
| `/` or `/letter` | Signed-out login renders cleanly on desktop and mobile. Switch between Sign In, Create Account (verify Username, Email, Password, password visibility toggle, and circular Terms & Conditions toggle validation), and Forgot Password. |
| `/love/demo` | The envelope renders while signed out. Open it and check that an incorrect attempt leaves the envelope locked. For an unlock test, use the demo value defined in `src/features/layout/ReceiverFlow.jsx`. |
| `/love/demo/game1` | Test both the unlocked envelope and direct route. Catch five hearts in 30 seconds by touch, mouse or lane keys 1–4. Check immediate pop and bomb sounds, mute (M), pause (P), tab hiding, and retry after timeout or three bombs. Open letter must lead to `introduction` under the same gift link. |
| `/love/demo/game2` | With synthetic photo data, check the nine shuffled tiles on phone and desktop. Try a wrong drop and cancel a drag, then solve by touch, mouse and keyboard. Check that Hint survives placement and pause (P), mute (M) silences feedback, Play again resets the tray and Continue reaches the same gift's `pictureMessage`. Check empty photo fallback and retry after a failed load. |
| `/memories` and `/love/demo/pictureMessage` | Check the signed-out entry and receiver loading, error/retry, and empty states with synthetic data. With filled fixtures, verify live draft preview, photo-only and story-only covers, and that flipping a scrolled card keeps its page position. Open every filled card and follow Continue to `game3`. |
| `/love/demo/game3` | Check WASD, mobile movement controls, collision feedback, and retry. The win action should lead to `finalMessage` under the same gift link. |
| `/invitation` and `/love/demo/finalMessage` | Check the signed-out sender entry and receiver loading, retry, and empty states at 1280 × 800 and 390 × 844. With synthetic data, check separate Cover and Replace actions, autoplay iframe mount and removal on preview exit, and stable scroll while using vibes, covers, thumbnails, and RSVP choices. |
| `/love/demo/ending` | The closing message animates. Refresh the deep link and verify that it renders again. |

Use a browser’s console and network panel to check the touched route for runtime errors and missing assets. On a production build, `npm run preview -- --host 127.0.0.1` serves the current `dist/`. Its Firebase and Cloudinary settings are whatever Vite embedded at build time.

## Integration setup

1. Use an isolated Firebase development project with Firestore and email/password sign-in. Enable Google sign-in and authorize the test host if testing the Google button. Apply the development project’s access rules when testing signed-out reads and receiver RSVP writes. The repo does not define or deploy Firestore rules.
2. Create `.env.local` from [`.env.example`](../.env.example) if it does not exist. Set its Firebase Web app values. For image uploads, set the development Cloudinary cloud and unsigned preset. `VITE_*` values are readable in the browser. Keep private service credentials outside them.
3. Run `npm run dev -- --host 127.0.0.1` and use a disposable account, sample text, and test images. Restart Vite after editing env files. Check the configured development project before doing any writes or uploads.

## Integration scenarios by feature

| Feature | What to verify |
| --- | --- |
| Auth and sender navigation | Sign up with Username + accepted Terms or log in with a disposable account. Confirm first-time users see the Greeting & Occasion Picker (`Ask for a Date` vs `Birthday Greeting`), choosing an occasion lands on the `/` Home Dashboard with live Gift Readiness, switching occasions updates copy and nav labels, the desktop navbar and mobile slide-over drawer reach each sender page, and logout returns to login. |
| Letter | Save a short letter, then a multi-page version with line breaks. Reload and confirm the saved text. Open `/preview` and the generated link’s `introduction` route in a signed-out window and check typing, skip, and pagination. |
| Memories | Upload a test image and save a caption. Reload, change just the caption, save again, and confirm that the image URL survives. Check card order and the continue button in the receiver view. |
| Invitation | Check readiness for vibe, time, cover, and note. Open an unsaved draft in Full Receiver Preview on desktop and Live Preview on mobile. Save three photos with a non-first cover. Verify slot positions, selected index, and Firestore precedence over a conflicting local draft on reload. Edit just the note and check that saved image URLs are reused. In a signed-out gift, check YouTube and Spotify autoplay, fallback controls, and Stop Audio. |
| Link generation | Check that a missing required collection produces an error. Create the required data, generate a link, and check the resulting URL and Firestore metadata against the [documented current behavior](architecture.md#current-implementation-gaps). |
| Puzzle upload | Try a valid PNG, JPEG, or WebP and check preview, reload, Cloudinary upload, 3-doc Firestore cleanup, and receiver `game2` displaying the uploaded image. Try an unsupported type and a file above 5 MB. |
| Receiver response | Verify both choices and the minimum of 10 trimmed characters for a decline. In sender preview, check the inline confirmation. In a signed-out gift, verify that RSVP writes to `Senders/{uid}/finalMessage/recieverResponse` and opens `ending`. |

When reporting verification, name the command or route you exercised and its result. If you lack a configured development project or hit a documented implementation gap, record the scenario that remains unverified.
