# Antigravity readiness

- **Branch** `codex/antigravity-readiness`
- **Goal and outcome** Make the repo easy to open and continue in Antigravity and other coding tools. Save future work as a local commit and as a checkpoint on the working agent’s GitHub branch.
- **Changes and decisions** `AGENTS.md` is the shared source of instructions. Gemini CLI and Claude Code import it through their native entry files. The two Antigravity skills cover orientation and session checkpoints. The product guide maps requests to current feature owners. The local Git hook protects `main` when enabled. The original `WORKFLOW.md` matches its starting Git blob.
- **Verification** `npm run check` passed with three tests, four known receiver dependency warnings, and the existing bundle-size warning. Both skill manifests passed validation, and local documentation links resolved. A temporary Git repository verified an allowed task-branch push, blocked `main` updates and deletion, blocked a mixed push, and accepted the explicit one-process override in the fixture. Antigravity UI discovery and cloud integrations were outside these checks.
- **Resume** For the next task, use the feature guide and the agent’s dedicated branch. Use the checkpoint skill or workflow to save each working session.
