# Working in Valentine’s Gift

This repository is a browser SPA built with React, Vite, JavaScript ES modules, Tailwind CSS, and Framer Motion. Firebase Auth and Firestore provide accounts and persistence. Cloudinary handles image uploads.

## Start here

- Read [the architecture map](docs/architecture.md) for the active pages and data contracts. Trace the feature from `src/App.jsx`, `src/shared/ui/MainContent.jsx`, or `src/features/receiver/RecieverUI.jsx` before editing. Some similarly named components are older experiments outside these routes.
- Read [WORKFLOW.md](WORKFLOW.md) when a task involves intended product behavior. Check the implementation gaps in the architecture map before treating a workflow note as shipped functionality.
- Inspect `git status --short --branch` before editing. Preserve existing changes and keep the diff focused on the requested behavior.

## Code and data

- Keep feature-specific state and UI under `src/features`. Reuse shared UI and guide components under `src/shared` and the theme in `src/index.css`.
- Follow the existing container, hook, and view split where a feature already uses it. Clean up timers, subscriptions, and browser listeners when a component unmounts or its inputs change. React Strict Mode is enabled.
- Trace Firestore paths from both the writer and the reader. Most sender functions use the authenticated UID even where a parameter is named `userEmail`. Preserve persisted field and document names, nullable fields, image slot positions, and local draft compatibility when changing a caller.
- Use exact casing for imports and URLs under `public/`. Linux CI and deployment resolve filenames case-sensitively.
- Use the synthetic smoke server for UI checks and isolated development services with disposable accounts and images for integration tests. Keep environment files, real gift links, credentials, IDs, and user content out of logs, commits, and examples.
- When adding a client environment variable, update `.env.example` and give the smoke server a synthetic value if the app reads it there.

## Verify changes

- Run `npm ci` for a fresh checkout and `npm run check` before finishing. The check runs ESLint, Node tests, and the Vite build. GitHub Actions runs the same command on Linux.
- For UI changes, run `npm run dev:smoke` and use [the matching browser scenario](docs/verification.md). Check both mobile and desktop when navigation, player controls, or responsive layout changes.
- For Firestore or upload changes, exercise the sender write and receiver read against isolated development services when available. Check reload, empty data, failure, and retry where they affect the change. Report which integration checks you ran and any checks still pending.
