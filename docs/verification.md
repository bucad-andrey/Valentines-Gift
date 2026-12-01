# Verification

## Automated checks

```sh
npm ci
npm run check
```

The check runs `npm run lint`, `npm test`, and `npm run build` in that order. Run any of these individually while iterating. The tests cover sender letter pagination and exact filename casing for static `public/` assets. The build verifies the app’s import graph and produces `dist/`. GitHub Actions runs the same check on a clean Linux checkout without cloud settings. Receiver data effects currently emit four dependency warnings, and the build emits a large JavaScript chunk warning. The check still exits successfully.

## Browser smoke tests

Run `npm run dev:smoke` and use the loopback URL printed by Vite. This server uses synthetic Firebase configuration, skips Analytics, and ignores local environment files. Start with a fresh browser profile or private window so local drafts and auth state are isolated. The app can still request external resources such as Google Fonts and the puzzle’s sample picture. Sign-in and data operations require the integration setup below.

| Open | Verify |
| --- | --- |
| `/` or `/letter` | Signed-out login renders. Switch to signup and back. Open the password reset screen and return to login. |
| `/love/demo` | The envelope renders while signed out. Open it and check that an incorrect attempt leaves the envelope locked. For an unlock test, use the demo value defined in `src/features/sender/core/EnvelopeGate.jsx`. |
| `/love/demo/game1` | Start the game, tap a heart to gain a point, and check that a bomb costs one life. Verify retry after loss and that the win button leads to `introduction` under the same gift link. |
| `/love/demo/game2` | Toggle the hint, try a wrong drop, then check that correctly placed pieces snap into position. Exercise drag with a mouse and on a touch viewport. |
| `/love/demo/game3` | Check WASD, mobile movement controls, collision feedback, and retry. The win action should lead to `finalMessage` under the same gift link. |
| `/love/demo/ending` | The closing message animates. Refresh the deep link and verify that it renders again. |

Use a browser’s console and network panel to check the touched route for runtime errors and missing assets. On a production build, `npm run preview -- --host 127.0.0.1` serves the current `dist/`. Its Firebase and Cloudinary settings are whatever Vite embedded at build time.

## Integration setup

1. Use an isolated Firebase development project with Firestore and email/password sign-in. Enable Google sign-in and authorize the test host if testing the Google button. Apply the development project’s access rules when testing signed-out reads. The repo does not define or deploy Firestore rules.
2. Create `.env.local` from [`.env.example`](../.env.example) if it does not exist. Set its Firebase Web app values. For image uploads, set the development Cloudinary cloud and unsigned preset. `VITE_*` values are readable in the browser. Keep private service credentials outside them.
3. Run `npm run dev -- --host 127.0.0.1` and use a disposable account, sample text, and test images. Restart Vite after editing env files. Check the configured development project before doing any writes or uploads.

## Integration scenarios by feature

| Feature | What to verify |
| --- | --- |
| Auth and sender navigation | Sign up or log in with a disposable account. Confirm `/` lands on `/letter`, the header can reach each sender page, and logout opens the login view. Check the mobile drawer when changing navigation. |
| Letter | Save a short letter, then a multi-page version with line breaks. Reload and confirm the saved text. Open the generated link’s `introduction` route in a signed-out window and check typing, skip, and pagination. |
| Memories | Upload a test image and save a caption. Reload, change just the caption, save again, and confirm that the image URL survives. Check card order and the continue button in the receiver view. |
| Invitation | Verify missing-field feedback. Save a future local time, multiple location images with one selected, a message, and an optional soundtrack. Reload and verify that image positions and selected index survive. Open the receiver `finalMessage` route and check the details and embed. |
| Link generation | Check that a missing required collection produces an error. Create the required data, generate a link, and check the resulting URL and Firestore metadata against the [documented current behavior](architecture.md#current-implementation-gaps). |
| Puzzle upload | Try a valid PNG, JPEG, or WebP and check the preview and reload. Try an unsupported type and a file above 5 MB. Reserve save and cleanup tests for an isolated project after the UID wiring is repaired. |
| Receiver response | Verify yes/no choice and the minimum text length for a declined invite. Reserve persistence tests for an isolated project and account for the known sender-key and auth issues. |

When reporting verification, name the command or route you exercised and its result. If you lack a configured development project or hit a documented implementation gap, record the scenario that remains unverified.
