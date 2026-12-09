# Session handoff — Draw.io architecture

- **Branch** `codex/drawio-architecture`, based on the checked-out `7d8690d` revision from `antigravity/auth-home-nav-redesign`.
- **Goal and outcome** Mapped the current browser app, Sender Studio, receiver journey, and storage contracts in four editable draw.io pages. Application source was untouched.
- **Changes and decisions** [The diagram file](../architecture.drawio) is linked from [the architecture guide](../architecture.md). The diagrams distinguish the `generatedURL` metadata record from the UID used by the receiver URL, and show the existing Firestore document names.
- **Verification** `npm.cmd run check` passed (lint, 10 tests, production build). Validated the editable cells and connector endpoints, and exported and reviewed all four pages with draw.io Desktop. UI smoke and live service checks were outside this documentation-only change.
- **Resume** Open `docs/architecture.drawio` in draw.io to edit. Update the relevant page when routes, service boundaries, or data contracts change.
