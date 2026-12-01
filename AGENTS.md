# Working in Valentine’s Gift

This repository is a browser SPA built with React, Vite, JavaScript ES modules, Tailwind CSS, and Framer Motion. Firebase Auth and Firestore provide accounts and persistence. Cloudinary handles image uploads.

## Start here

- Read [the architecture map](docs/architecture.md) for the active pages and data contracts. Trace the feature from `src/App.jsx`, `src/features/layout/SenderLayout.jsx`, or `src/features/layout/ReceiverFlow.jsx` before editing.
- Use [the product context](docs/product-context.md) for the sender and receiver experience. Read [WORKFLOW.md](WORKFLOW.md) when the task involves the original product intent. Preserve the user's `WORKFLOW.md` verbatim and put new notes in `docs/`.
- Inspect `git status --short --branch` before editing. Preserve existing changes and keep the diff focused on the requested behavior.
- When resuming work, read the relevant [session handoff](docs/sessions/README.md) on the previous agent branch and confirm its claims against the current diff and code.

## Git and session handoff

- Work on a dedicated branch for your agent and task, such as `codex/<task>` or `antigravity/<task>`. Resume an existing agent branch only when continuing that work. Keep `main` for user-approved updates.
- Push only to your dedicated branch. A push or merge into `main` requires the user's explicit instruction and approval for that action. The standing instruction to save sessions to GitHub covers agent branches only.
- At the end of each working session, write a short handoff under `docs/sessions/`, commit it with the task's changes locally, and push the same commit to the dedicated GitHub branch. Record verification, blockers, and the next step. Leave unrelated edits and private data outside the commit. Follow [the agent workflow](docs/agent-workflow.md) for checkpoint commands and resuming work.

## Code and data

- Organize code by domain under `src/features/<domain>/`, keeping related hooks, helpers, and subcomponents together in one self-contained file per distinct view/role. Keep shared UI under `src/shared/`, shared Firebase/Firestore/Cloudinary logic in `src/lib/firebase.js`, and global styles/theme in `src/index.css`.
- Clean up timers, subscriptions, object URLs, and browser listeners when a component unmounts or its inputs change. React Strict Mode is enabled.
- Keep pure utilities that are unit-tested by `node --test` in plain `.js` files (without JSX) so native Node tests and React Fast Refresh stay clean.
- Trace Firestore paths from both the writer and the reader in `src/lib/firebase.js`. Preserve persisted field and document names, nullable fields, image slot positions, and local draft compatibility when changing a caller.
- Use exact casing for imports and URLs under `public/`. Linux CI and deployment resolve filenames case-sensitively.
- Use the synthetic smoke server for UI checks and isolated development services with disposable accounts and images for integration tests. Keep environment files, real gift links, credentials, IDs, and user content out of logs, commits, and examples.
- When adding a client environment variable, update `.env.example` and give the smoke server a synthetic value if the app reads it there.

## Verify changes

- Run `npm ci` for a fresh checkout and `npm run check` before finishing. The check runs ESLint, Node tests, and the Vite build. GitHub Actions runs the same command on Linux.
- For UI changes, run `npm run dev:smoke` and use [the matching browser scenario](docs/verification.md). Check both mobile and desktop when navigation, player controls, or responsive layout changes.
- For Firestore or upload changes, exercise the sender write and receiver read against isolated development services when available. Check reload, empty data, failure, and retry where they affect the change. Report which integration checks you ran and any checks still pending.
