# Architecture

Open [the editable architecture diagrams](architecture.drawio) in draw.io for four views of the current implementation: system overview, Sender Studio, receiver journey, and data and storage.

`src/main.jsx` mounts `App` in React Strict Mode with `src/index.css`. `App` subscribes to Firebase Auth state via `useAuthState` in `src/lib/firebase.js`, then mounts `BrowserRouter` with lazy-loaded route bundles. The receiver route renders independently of whether a user is signed in. Other routes render `Auth` for signed-out visitors and `SenderLayout` for signed-in users.

## Routes and owners

| Entry | Active owner | Behavior |
| --- | --- | --- |
| Signed-out sender entry | `features/auth/Auth.jsx` | Responsive login, signup (username, email, password, circular Terms & Conditions toggle), Google sign-in, password reset, branding, and subtle drifting ambient emojis using `authUtils.js`. |
| `/` while signed in (first-time / unset occasion) | `features/home/OccasionOnboarding.jsx` | Full-screen personalized welcome and first-time occasion picker (`Ask for a Date` vs `Birthday Greeting`) mounted by `SenderLayout.jsx` until `Senders/{uid}.giftOccasion` is chosen. |
| `/` while signed in | `features/layout/SenderLayout.jsx` & `features/home/HomeDashboard.jsx` | Renders the floating frosted-glass desktop navbar, mobile top bar + slide-over glass drawer, and the Gift Studio Home Dashboard with live occasion switching, readiness checklist, and receiver experience overview (`studioUtils.js`). |
| `/letter` | `features/letter/LetterEditor.jsx` | Receives `occasion` from Sender Studio. Edits up to six new 300-character sheets, shows every sheet in longer saved letters, and saves one text string. Local writes use `letterSent`. |
| `/preview` | `features/letter/LetterReader.jsx` | Receives `isPreview` from Sender Studio. Reveals the current editor draft when opened from the editor and subscribes to the saved letter on direct entry. |
| `/memories` | `features/memories/MemoriesEditor.jsx` | Receives `occasion` from Sender Studio. Edits six keepsakes with shared `LoveCard.jsx` photo and story faces, tracks per-slot changes, and previews the current draft in `MemoriesViewer.jsx`. |
| `/invitation` | `features/invitation/InvitationEditor.jsx` | Edits occasion-specific vibes, timing, three fixed location slots, dress code, soundtrack, and note. The desktop keepsake updates as the sender types. Full Receiver Preview and the mobile Live Preview show the current draft in place. |
| `/puzzle` | `features/games/PuzzleUploader.jsx` | Validates PNG/JPEG/WebP images (<= 5 MB), persists local draft previews, uploads to Cloudinary, and maintains latest 3 Firestore records. |
| `/generateUrl` | `features/share/ShareLink.jsx` | Verifies letter, memories, and invitation collections before writing gift metadata and displaying the share link. |
| `/love/:giftId/*` | `features/layout/ReceiverFlow.jsx` | Mounts the envelope gate, receiver mini-game/content route tree, and closing ending screen. |

Paths in this table are relative to `src/`.

Receiver route order under `/love/:giftId`:

1. The index renders `EnvelopeGate` (inline in `ReceiverFlow.jsx`). Unlocking the envelope reveals `ChaseMyHeart` in place. `game1` also renders `features/games/ChaseMyHeart.jsx` directly.
2. `introduction` renders `features/letter/LetterReader.jsx`, subscribing to the sender's letter, repaginating when the paper dimensions or font metrics change, and revealing each sheet one character at a time. The final sheet leads to the puzzle.
3. `game2` renders `features/games/PuzzleGame.jsx` (You Complete Me). The newest uploaded photo is decoded into a square canvas with padding that preserves the full image. Empty results use the bundled sample ([Yasin Onus on Unsplash](https://unsplash.com/photos/HqwxB80Mzjw)). Failed loads offer retry or the sample. The receiver matches nine shuffled tiles by dragging, tapping or keyboard, then opens `pictureMessage`. Both the first game and puzzle use `features/games/gameAudio.js` for low-latency sound.
4. `pictureMessage` renders `features/memories/MemoriesViewer.jsx` for the gift's sender ID. It shows nonempty keepsakes in slot order, unlocks Continue after each card has been flipped, and offers Continue directly when the gift has no memories.
5. `game3` renders `features/games/EatMeGame.jsx` with a cached head sprite (`features/games/head.jpg`), WASD keyboard controls, and mobile touch controls.
6. `finalMessage` renders `features/invitation/InvitationViewer.jsx`, including the selected cover, a location switcher, a keepsake note, an autoplaying YouTube or Spotify soundtrack, and the signed-out-compatible RSVP form leading to `ending`.

Shared UI lives in `src/shared/Guide.jsx` (floating help button + modal + topic copy) and `src/shared/ImageUploader.jsx` (file picker + blob preview cleanup). All custom theme tokens, keyframes, and helper classes live in `src/index.css`.

The Letter editor and reader share the responsive gingham frame in `features/letter/LetterDecor.jsx` and seven individually cropped `public/letter*.png` stickers. The editor keeps sheet boundaries while writing and joins manual sheets with a line break. Saved letters keep the raw text format and are repaginated on reload. Reader pagination fits the visible paper and preserves the full text.

The Memories editor and viewer share sorting, photo validation, card status, and occasion copy in `features/memories/memoriesUtils.js`. The viewer accepts `previewCards`, `occasion`, and `onExitPreview` for in-studio preview with the live draft photos and stories. In a gift link, it reads the saved cards and uses the sender's occasion when the profile is available.

The Invitation editor and viewer share presets, legacy type resolution, dates and countdowns, image validation, readiness, and soundtrack parsing in `features/invitation/invitationUtils.js`. Full preview, mobile preview, and saved receiver views request soundtrack autoplay on mount, with player controls for browsers that require a tap. Exiting preview removes the player. The desktop keepsake shows soundtrack detection while typing. Preview RSVP shows feedback in place, and live RSVP calls the existing Firestore helper.

## Firestore and Cloudinary

`src/lib/firebase.js` owns Firebase initialization, `useAuthState`, Cloudinary uploads, and every Firestore read/write helper across sender and receiver features.

| Firestore path | Stored data and behavior |
| --- | --- |
| `Senders/{uid}` | Account profile created on signup or Google login. Stores `uid`, `email`, `createdAt`, optional `username`, and optional `giftOccasion` (`"date"` or `"birthday"`) with `occasionUpdatedAt`. The document key is the Firebase Auth UID. |
| `Senders/{uid}/message1/message` | Letter string in `value` and an `updatedAt` timestamp. The receiver subscribes to this document. |
| `Senders/{uid}/loveCards/card-{index}` | Memory text in `value`, an optional `image` URL, and `updatedAt`. A text-only edit preserves the existing image. |
| `Senders/{uid}/finalMessage/senderInvitation` | `invitationType`, `when`, `where.images`, `where.selectedIndex`, `dressCode`, `soundtrackUrl`, `message`, and `createdAt`. The image slots can contain `null`. |
| `Senders/{uid}/finalMessage/recieverResponse` | `receiverResponse` with `attending`, `message`, and `createdAt`. Preserves the existing document name (`recieverResponse`) for backwards compatibility. |
| `Senders/{uid}/generatedURL/{generatedId}` | Generated record with `senderEmail` (the UID), `refs.basePath`, timestamps, `response`, and an `analytics` object. `expiresAt` is a numeric Unix time in milliseconds. |
| `Senders/{uid}/game/puzzle/puzzlePictures/{imageId}` | `imageUrl`, `fileName`, `fileSize`, and `uploadedAt`. Cleanup retains the latest three Firestore metadata documents, while Cloudinary files retain their own lifecycle. |

Cloudinary receives image bytes through a browser upload with the configured unsigned preset. Firestore stores URLs and metadata. See [the integration setup](verification.md#integration-setup) for service requirements.

## Browser storage

| Key | Owner and format |
| --- | --- |
| `letterSent` | Raw letter text written by `LetterEditor.jsx` and read as a fallback by `fetchMessage`. |
| `invitePage_draft` | JSON managed by `InvitationEditor.jsx` with form values, selected location index, previews, and uploaded URLs. A saved Firestore invitation takes precedence on load. |
| `puzzleUploaderDraft` | JSON managed by `PuzzleUploader.jsx` with `preview` and `uploadedUrl`. Reload restores preview and URL; a new upload requires a selected `File`. |
| `vg_sender_occasion_{uid}` | Local cache of the signed-in sender's chosen `giftOccasion` (`"date"` or `"birthday"`) managed by `SenderLayout.jsx`; Firestore `Senders/{uid}.giftOccasion` takes precedence on load. |

## Current implementation gaps

These are remaining product gaps to account for when planning future work:

| Area | Current behavior |
| --- | --- |
| Share links and expiration | Generation writes a randomized metadata ID, then returns `/love/{uid}`. Receiver views use that URL parameter as the sender UID. There is no receiver-side metadata lookup, expiry enforcement, or seven-day deletion job. Firebase rules and hosting-side settings live outside this repo. |
| Envelope and soundtrack | The envelope checks a hard-coded client-side value (`"i"`). This is a UI gate; there is no sender-configurable envelope secret or soundtrack consent screen. Music links and embeds live on the final-message page. |
| Puzzle mistakes | The puzzle displays a maximum mistake count and continues beyond that count. |
