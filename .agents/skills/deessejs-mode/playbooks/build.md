# Build

Use this playbook for authorized implementation work. Keep the change within the user's scope and route only to the workflow that improves the result. Cleanup tools are intentionally outside this playbook.

For user-facing documentation in `apps/docs`, route through [Documentation](documentation.md). Start at the requested stage: a narrow correction to a named page can go directly to authoring, while a new area usually needs an information architecture map and a page outline first. The docs playbook owns stop points. Do not infer authorization for later stages from a request that asks only for a map, outline, or review.

## Implementation path

1. Read root `AGENTS.md` and the owning workspace guide. Inspect the current behavior, relevant tests, and package scripts before changing code.
2. If the task requires a nontrivial interface, state ownership, package boundary, or architecture decision, use the [Design playbook](design.md) first. Continue implementation after the design is clear because the user's implementation request already authorizes it. Skip Design for a clear local change.
3. Choose verification based on risk, changed contracts, and repository precedent. Do not turn ordinary feature work into a test-first ritual.
4. If the user asks for TDD, test-first work, or regression coverage, or the task is a bug with a clear, cheap executable test path, use [TDD](../../tdd/SKILL.md). Otherwise skip TDD while still adding or updating the tests appropriate to the task.
5. For implementation or review that touches `.ts` or `.tsx`, read [TypeScript best practices](../../typescript-best-practices/SKILL.md). Follow the owning workspace's compiler, runtime, and schema conventions.
6. Make the smallest complete change, run the focused verification first, and expand checks when the changed contracts or failure impact warrant it. Report exact commands and evidence, including any checks skipped and why.

## Conditional steps

Explain a skipped workflow only when that skip changes the expected coverage or outcome. TDD is not a substitute for choosing suitable test coverage. Design, TDD, and TypeScript guidance solve different problems and are not an automatic sequence for every request.
