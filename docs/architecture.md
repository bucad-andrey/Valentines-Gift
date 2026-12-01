# Architecture

`src/main.jsx` mounts `App` in React Strict Mode. `App` waits for Firebase Auth state from `src/hooks/userAuth.js`, then mounts `BrowserRouter`. The receiver route renders independently of whether a user is signed in. Other routes render `AuthContainer` for signed-out visitors and the sender shell for signed-in users.

## Routes and owners

| Entry | Active owner | Behavior |
| --- | --- | --- |
| Signed-out sender entry | `features/auth/components/AuthContainer.jsx` | Login, signup, password reset, and verification views. `features/auth/hooks/useAuth.js` owns auth actions. |
| `/` while signed in | `features/sender/core/EventForm.jsx`, `shared/ui/MainContent.jsx` | Renders the header and sender routes, then redirects to `/letter`. `shared/ui/Header.jsx` contains the desktop tabs and mobile drawer. |
| `/letter` | `features/sender/Letter/LetterContainer.jsx` | Loads and saves the text. `useLetter` edits it in 300-character pages. `LetterView` and `LetterDecor` render the editor. |
| `/memories` | `features/sender/message/LoveCardPage.jsx` | Edits up to six image and message cards through `useLoveCards`. `LoveCard` also renders the receiver view. |
| `/invitation` | `features/sender/Invitation/InvitePage.jsx` | Edits the event type, local date and time, up to three location photos, dress code, soundtrack, and message. |
| `/puzzle` | `features/sender/game/puzzleUploader/` | Validates images, previews files in the browser, and attempts to upload images and maintain their metadata. |
| `/generateUrl` | `features/sender/url/GenerateURL.jsx`, `generateGiftURL.jsx` | Checks for letter, memories, and final-message collections before creating gift metadata and generating a link. |
| `/love/:giftId/*` | `features/receiver/RecieverUI.jsx` | Mounts the receiver route tree below. The filename retains its existing spelling. |

Paths in this table are relative to `src/`.

Receiver route order under `/love/:giftId`:

1. The index renders `features/sender/core/EnvelopeGate.jsx`. Unlocking the envelope displays `ChaseMyHeart` in place. `game1` also renders this game on its own route.
2. `introduction` uses `features/receiver/Introduction/previewLetter.jsx` to subscribe to the letter, paginate by rendered height, and animate the text.
3. `game2` uses `features/games/puzzle/`. `Puzzle.jsx` wires the board, tray, and pieces to `usePuzzleGame.js`, which handles pointer capture, snapping, and completion.
4. `pictureMessage` uses `PictureMessage.jsx` and the shared `LoveCard` view. Continue appears after the receiver flips all available cards.
5. `game3` uses `features/games/eatMe/`. `useSnakeGame.js` owns movement, collisions, and score. `GameCanvas.jsx` draws the board. `EatMe.jsx` provides WASD and touch controls.
6. `finalMessage` renders `FinalMessage.jsx`, including location photos, music embeds, and the response form. A successful response leads to `ending`.

The first game lives in `features/games/chasemyHeart/`. `ChaseMyHeart.jsx` owns spawning, timers, and navigation. `reducer.js` handles score, lives, win, and loss. `FloatingItem.jsx` handles rendering and pointer input.

For the letter, start with `LetterContainer.jsx` and `previewLetter.jsx`. The older sender `Letter.jsx` and `core/IntroPage.jsx` have stale imports. `features/auth/components/CreateForm.jsx` is also outside the active route. `features/receiver/EnvelopeGate.jsx` duplicates the envelope that the receiver route actually imports from the sender directory.

## Firestore and Cloudinary

`src/config/firestore.js` initializes Firebase. `src/config/firestoreHelpers.js` owns the shared letter, memories, invitation, and response functions plus the Cloudinary upload. URL generation and the puzzle uploader also access Firestore from their feature folders.

| Firestore path | Stored data and behavior |
| --- | --- |
| `Senders/{uid}` | Account profile created on signup or Google login. The document key is the Firebase Auth UID. |
| `Senders/{uid}/message1/message` | Letter string in `value` and an `updatedAt` timestamp. The receiver subscribes to this document. |
| `Senders/{uid}/loveCards/card-{index}` | Memory text in `value`, an optional `image` URL, and `updatedAt`. A text-only edit preserves the existing image. |
| `Senders/{uid}/finalMessage/senderInvitation` | `invitationType`, `when`, `where.images`, `where.selectedIndex`, `dressCode`, `soundtrackUrl`, `message`, and `createdAt`. The image slots can contain `null`. |
| `Senders/{senderKey}/finalMessage/recieverResponse` | `receiverResponse` with `attending`, `message`, and `createdAt`. The current caller supplies a hard-coded sender key. Preserve the stored spelling unless migrating the path. |
| `Senders/{uid}/generatedURL/{generatedId}` | Generated record with `senderEmail` (the UID), `refs.basePath`, timestamps, `response`, and an `analytics` object. `expiresAt` is a numeric Unix time in milliseconds. |
| `Senders/{uid}/game/puzzle/puzzlePictures/{imageId}` | `imageUrl`, `fileName`, `fileSize`, and `uploadedAt`. Cleanup is intended to keep three Firestore metadata documents, while the Cloudinary files retain their own lifecycle. |

Cloudinary receives image bytes through a browser upload with the configured unsigned preset. Firestore stores URLs and metadata. See [the integration setup](verification.md#integration-setup) for service requirements.

## Browser storage

| Key | Owner and format |
| --- | --- |
| `letterSent` | Raw letter text written by `LetterContainer` and read as a fallback by `fetchMessage`. |
| `invitePage_draft` | JSON from `InvitePage` with form values, the selected location index, preview URLs or data URLs, and uploaded URLs. A saved Firestore invitation takes precedence on load. |
| `puzzleUploaderDraft` | JSON with `preview` and `uploadedUrl`. Selecting a file stores a data URL. A successful upload stores its URL. Reload restores the preview and URL. A new upload needs a selected `File`. |
| `debugChaseMyHeart` | The value `1` enables extra first-game diagnostics. |
| `sharePage_draft`, `app_data`, `draftMessage` | Older storage helpers and draft keys. Check callers before changing or removing these. |

## Current implementation gaps

These are code-review findings to account for when planning or verifying a change.

| Area | Current behavior |
| --- | --- |
| Share links and expiration | Generation writes a randomized metadata ID, then returns `/love/{uid}`. Receiver views use that URL parameter as the sender UID. The app has no receiver-side metadata lookup, expiry enforcement, or seven-day deletion job. Firebase rules and hosting-side settings live outside this repo. |
| Envelope and soundtrack | The envelope checks a hard-coded client-side value. This is a UI gate. There is no sender-configurable envelope secret or soundtrack consent screen. Music links and embeds are on the final-message page. |
| Receiver response | Submitting requires a signed-in account with an email and targets a hard-coded sender key. Signed-out recipients can reach the form, but submission returns early. Use an isolated project for any response test. |
| Sender previews | `/preview` has a misspelled route prop and the preview component uses a hard-coded account. The invitation preview button points to `/finalMessage`, which the sender router does not define. |
| Puzzle upload | The sender route supplies a hard-coded UID. The hook passes `userEmail` to a service expecting `userUID` and the service uploads to Cloudinary before writing metadata. The receiver puzzle still uses the fallback image in `puzzleConfig.js`. |
| Auth recovery | The forgot-password form calls a missing hook action. The verification view has no working resend handler. |
| Puzzle mistakes and game audio | The puzzle displays a maximum mistake count and continues beyond that count. The audio files in `public/` are currently unused. |
