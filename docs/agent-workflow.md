# Agent workflow

Open the repository root in the coding tool. Start with [AGENTS.md](../AGENTS.md), then use the [feature guide](product-context.md) and [architecture](architecture.md) to find the current implementation. The [verification guide](verification.md) covers both local smoke mode and isolated service testing.

## Antigravity and other tools

Antigravity discovers the root `AGENTS.md` and project skills under `.agents/skills/`. Use `/valentines-orient` when opening or resuming work and `/valentines-checkpoint` when saving a session. The skill files also work as plain Markdown procedures for tools without slash commands. [Antigravity rules](https://antigravity.google/docs/rules/), [Antigravity skills](https://antigravity.google/docs/skills/).

`GEMINI.md` and `CLAUDE.md` import the shared instructions for Gemini CLI and Claude Code. Tools that do not find instructions automatically can start by opening `AGENTS.md` directly. [Gemini CLI memory imports](https://geminicli.com/docs/reference/memport/), [Claude Code memory](https://code.claude.com/docs/en/memory).

## Start or resume a branch

1. Inspect `git status --short --branch` and `git branch -vv`. Leave unrelated edits in place. If they would interfere, use a separate worktree or surface the conflict before staging.
2. For new work based on `main`, run `git fetch origin main` and create a branch from the fetched `origin/main`, using your tool's prefix. For example, `git switch -c antigravity/fix-letter origin/main`. For a continuation, use the existing dedicated branch and read its recent commits and relevant handoff.
3. Inspect `git remote get-url --push origin` and `git branch --show-current` before publishing. Confirm that the checkout and GitHub destination belong to this project and that the branch is your dedicated task branch.

## Save each working session

1. Run `npm run check` and the relevant feature checks. For an interrupted session, record what ran and what remains pending.
2. Add a new [session handoff](sessions/README.md). Include the branch, changes, decisions, checks, and next step. Use a plain summary of project work and keep credentials, private data, and chat transcripts outside the repo.
3. Stage individual task files and the handoff with `git add -- <paths>`. Review `git diff --cached --check` and `git diff --cached --stat`. Commit locally with a descriptive message. On a session with no code changes, commit the handoff by itself.
4. Push the explicit branch ref. For example, from `antigravity/fix-letter`, run `git push -u origin HEAD:refs/heads/antigravity/fix-letter`. Check `git ls-remote --exit-code origin refs/heads/antigravity/fix-letter` against `git rev-parse HEAD`. If the push fails, keep the local commit and report the pending GitHub checkpoint.

The session checkpoint is a Git commit and a Markdown handoff. It can be recovered by fetching the branch on another machine. Saving a branch does not authorize merging it or pushing to `main`.

## Local push guard

On a checkout with no custom `core.hooksPath`, enable the shipped hook with `git config --local core.hooksPath .githooks`. Check `git config --show-origin --get core.hooksPath` first and preserve an existing hook configuration. The hook rejects updates and deletions targeting `refs/heads/main`, including a push containing other refs. Use `VALENTINES_ALLOW_MAIN_PUSH=1` in the push process only after the user explicitly approves that specific update.

The guard covers command-line pushes from checkouts where the hook is enabled. GitHub website and API writes follow the repository’s server-side permissions and rules. [GitHub branch rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets).
