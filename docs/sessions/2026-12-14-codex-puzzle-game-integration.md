# You Complete Me integration

**Branch** `codex/puzzle-game-preview`

**Goal and outcome** Integrated the approved playable prototype into the receiver's second game. The preview controls stay local. Continue calls the existing callback when supplied or opens the gift's pictureMessage route.

**Changes and decisions** PuzzleGame now shows a 3×3 photo puzzle with stable tray slots, hint, pause, replay, tap, drag and keyboard input. The newest sender photo is decoded before play. An empty result uses the bundled sample. Failure or a 12-second timeout offers retry or the sample. Game audio is shared with Chase My Heart. No Firestore or upload contract changes.

**Verification** Project lint, all 45 tests in this checkout and production build passed. Chrome with synthetic smoke settings and stubbed sender photo results covered six viewport sizes, mouse and touch drag, cancellation, tap, keyboard placement, pause/resume, visibility change, resize during drag, hint, mute, victory, replay, and navigation. Checked portrait, landscape, empty and failed loads and recovery, plus first-game audio. No real gifts, live cloud integration or physical devices tested.

**Resume** Integrated on the dedicated branch. Optional follow-up is physical phone audio and isolated sender upload verification. Keep unrelated pending edits out of future commits.
