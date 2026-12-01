---
name: valentines-orient
description: Trace a Valentine’s Gift feature or resume an existing task before editing. Use when onboarding, switching agents, or locating routes, data contracts, and relevant checks.
---

# Orient in Valentine’s Gift

1. Read [AGENTS.md](../../../AGENTS.md), check Git status and the current branch, then follow the dedicated branch policy. For a continuation, find the latest relevant [session handoff](../../../docs/sessions/README.md) on that branch.
2. Use the [feature guide](../../../docs/product-context.md) to find the active entry point and the [architecture map](../../../docs/architecture.md) to identify the sender and receiver owners. Confirm the behavior in code. The original [WORKFLOW.md](../../../WORKFLOW.md) records product ideas and stays verbatim.
3. If a change touches persistence, trace the same values across the write, read, local draft, and UI. Preserve existing document keys, field shapes, and receiver links unless the task includes a migration.
4. Choose relevant checks from the [verification guide](../../../docs/verification.md). Use the synthetic server for browser-only smoke tests and an isolated development project when an integration test needs real services.
