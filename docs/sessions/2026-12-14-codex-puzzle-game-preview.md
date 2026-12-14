# You Complete Me preview

**Branch** `codex/puzzle-game-preview`

**Goal and outcome** Built the requested HTML preview for review without Figma. The playable file is local and ignored at `.previews/puzzle-game-prototype.html`. No production or Firebase changes.

**Changes and decisions** Stitched stationery, a Polaroid board, nine shuffled tiles in stable slots, unlimited attempts, persistent optional hint, drag or select then place, pause and mute. Local photos are decoded in the browser. The offline sample is Yasin Onus's Cappadocia photograph (Unsplash HqwxB80Mzjw). Web Audio handles synthesized feedback and the app's existing victory clip. Continue ends at a placeholder.

**Verification** Baseline synthetic game2 checks reproduced taps and cancelled touches counting as mistakes and 75px overflow at 425 × 621. Chrome checked the preview across eight states and five screen sizes with no vertical overflow. Tested mouse, simulated touch, cancelled drag, keyboard, hint retention, pause, completion, replay, mute toggle, portrait and landscape files, broken image retry and fallback. Project check passed with 41 tests in the current checkout. Physical-device audio and isolated services were not tested.

**Resume** Await prototype review before updating PuzzleGame. Preserve the existing sender image lookup, onComplete callback and navigation to pictureMessage. Keep unrelated pending edits out of the commit.
