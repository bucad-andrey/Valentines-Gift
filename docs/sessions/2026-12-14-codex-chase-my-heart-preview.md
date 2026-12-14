# Chase My Heart design preview

**Branch** `codex/chase-my-heart-preview`

**Goal and outcome** Reviewed the first receiver game and built a local, offline preview for approval. No application changes. The user chose a stitched gingham love-letter theme, five hearts, three lives and 30 seconds.

**Changes and decisions** The untracked `.previews/chase-my-heart-prototype.html` contains the viewport and state controls, embedded art and sounds, four separated falling lanes, a single elapsed clock, pause, retry and placeholder letter. It stays on the original workstation. Figma creation stopped on a label alignment error and the Starter tool quota blocked inspection. The local fallback in `.previews/figma/` passed JS syntax checking only. Figma rendering and interactions remain unverified.

**Verification** The project check passed. Chrome tested eight states across five sizes without vertical overflow and exercised touch scoring, pause, resume, win, timeout, retry and simulated bomb losses. The original game was checked with synthetic smoke settings on port 5198 because 5173 was occupied. Both entry routes showed 24px vertical overflow and equal field widths at 390 and 1280px. No evidence of a route-specific width bug. Audio quality and physical-device behavior remain untested.

**Resume** Finish and verify the editable Figma frames when access returns. Review the local prototype with the user before editing production. Keep the letter route and both entry paths intact. Address the 3s expiry versus 5s travel mismatch, item-driven cleanup and spawn timing, 1s timeout display, edge clipping, overlaps and HUD interference. Add pure gameplay tests and repeat browser checks after implementation. Preserve the unrelated pending edits in the checkout.
