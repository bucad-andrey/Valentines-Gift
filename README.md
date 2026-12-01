# Valentine’s Gift

Valentine’s Gift is a React and Vite app for writing a letter, collecting picture memories, and sharing an invitation. The receiver opens an envelope and plays three mini-games along the way.

## Run locally

Use Node.js 22.12 or later in the Node 22 release line. CI uses the version in [`.node-version`](.node-version). Install the locked dependencies from the repository root.

```sh
npm ci
npm run check
npm run dev:smoke
```

`npm run check` runs ESLint, the Node tests, and a production build. `npm run dev:smoke` serves the real app on loopback with synthetic Firebase settings. Open the URL it prints for the signed-out login screen, or append `/love/demo/game1` to try the first game. Authentication, saving, and uploads require configured development services. See the [verification guide](docs/verification.md) for the smoke routes and integration setup.

## Work on the app

- [AGENTS.md](AGENTS.md) has the starting points and working instructions for coding agents.
- [Product context](docs/product-context.md) explains the sender and receiver experience and where to start with each feature.
- [Architecture](docs/architecture.md) maps routes, feature ownership, persisted fields, and existing implementation gaps.
- [Verification](docs/verification.md) lists automated checks and browser scenarios by feature.
- [Agent workflow](docs/agent-workflow.md) covers Antigravity, dedicated branches, and saving sessions locally and on GitHub.
- [WORKFLOW.md](WORKFLOW.md) contains the product design notes.

Vercel serves the `dist/` build. The rewrite in [`vercel.json`](vercel.json) supports direct visits to client-side routes. Configure browser-facing environment variables in Vercel for deployments that use Firebase or Cloudinary.
