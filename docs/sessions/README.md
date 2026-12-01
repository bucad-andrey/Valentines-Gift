# Session handoffs

Keep one short Markdown entry per working session on that session’s dedicated branch. Use `YYYY-MM-DD-<agent>-<task>.md` with the date in the user's timezone. If a name already exists, append `-02`, `-03`, and so on. New sessions can find their predecessor with `git log -5 -- docs/sessions` on the task branch.

Include these fields:

- **Branch** with the exact Git branch name.
- **Goal and outcome** with what the user asked for and how far the session got.
- **Changes and decisions** with links or paths to the affected files and any decisions a later agent must preserve.
- **Verification** with checks run, outcomes, and anything skipped or blocked.
- **Resume** with the next actionable step or a note that the task is complete.

Use the [checkpoint workflow](../agent-workflow.md#save-each-working-session) to commit the handoff and its related changes. Git branch history and the final session report carry the actual local commit and push status.
