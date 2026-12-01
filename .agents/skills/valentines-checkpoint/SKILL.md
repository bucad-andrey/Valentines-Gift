---
name: valentines-checkpoint
description: Save a Valentine’s Gift working session as a local commit and a dedicated GitHub branch push. Use when wrapping up, pausing, or handing work to another agent.
---

# Checkpoint a session

1. Follow [AGENTS.md](../../../AGENTS.md) and the [checkpoint procedure](../../../docs/agent-workflow.md#save-each-working-session). Confirm the current branch and push remote are correct. A push or merge to `main` requires the owner's explicit authorization for the specific operation.
2. Review the task diff and record completed checks, warnings, and open work in a new [session handoff](../../../docs/sessions/README.md). Preserve the user's `WORKFLOW.md` verbatim.
3. Commit only the task's files and handoff, push the explicit destination ref on the dedicated branch, and verify the remote commit matches the local commit. If GitHub is unavailable, keep the local commit and report which step is pending.
