# Chase My Heart integration

**Branch** `codex/chase-my-heart-preview`

**Goal and outcome** Integrated the approved stitched-paper prototype in the real first game. Both receiver entries use the same viewport-sized game. Five hearts unlock the letter, with three lives and 30 seconds of active play. The standalone local preview also received the audio fix.

**Changes and decisions** `ChaseMyHeart.jsx` uses scoped CSS, envelope artwork, pure helpers in `chaseMyHeartUtils.js` and the Web Audio hook in `chaseMyHeartAudio.js`. The original MP3s remain unchanged. The hook predecodes them, detects the first audible sample and starts each source just before that sample. If a sound is unavailable or still loading, play continues. The existing receiver layout and unrelated game edits are outside this commit.

**Verification** Full project check passed with 41 tests in this checkout, including four new tests. Synthetic Chrome smoke checks on port 5198 covered five screen sizes, both entry paths, touch wins, letter navigation, three bomb hits, retry, mute, keyboard and pause. Source start calls took 0–7 ms from pointer down with about 3–5 ms of remaining lead-in. This excludes hardware output latency. The local preview passed 40 layout cases and its gameplay checks.

**Resume** Ready for device review. Physical phone and Bluetooth latency, background tab behavior on mobile OSes and real gift data were not tested. No persistence changes.
