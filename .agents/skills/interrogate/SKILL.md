---
name: interrogate
description: Adversarially review a stated DeesseJS intent against a concrete design or diff. Use when the user asks to challenge, stress-test, or find blind spots. Report findings with evidence and never apply them automatically.
---

# Interrogate

Try to disprove that a concrete design or change satisfies its stated intent. This is a review workflow. It does not repair findings or expand the implementation scope.

## Frame the review

1. Bound the target to the user's named scope. If none is named, use the relevant diff against its merge base and state that scope.
2. Restate the intent from the user's request and, where relevant, the issue, plan, or PR description. If the intent cannot be determined and materially changes the review, ask a focused question before judging correctness.
3. Read the relevant source, contracts, tests, and design record. Identify the paths and invariants most likely to contradict the stated intent.

## Test claims

1. Probe the design or diff for concrete counterexamples: broken contracts, uncovered state transitions, unsafe ownership assumptions, regressions, or paths that do not deliver the intended behavior.
2. Use delegation only when the current Codex session exposes suitable independent agents and their separate work will improve coverage. Give each reviewer a distinct angle or bounded slice. Do not assume provider-specific tools, models, or worktree isolation. If unavailable, review directly and do not claim independent coverage.
3. Support each finding with evidence, such as a relevant existing test, a command output, a small safe reproduction, or a specific source path and execution path. Follow repository instructions on running commands. Do not add or run tests unless the user asked to test or verify implementation. Otherwise, mark findings that need runtime proof as unverified. Do not alter project files as part of the review.
4. Separate verified findings from concerns that need further verification. For each finding, state severity or impact, the evidence, how it contradicts the intent, and what evidence would resolve uncertainty. Merge duplicate symptoms with the same cause.
5. Do not apply fixes, rewrite the design, or change the diff. Return the review so the user or implementation workflow can decide what to do.

## Output

State the reviewed intent and scope, then list verified findings with evidence. List unverified concerns separately with the missing proof. If none survive, say that no verified findings were found and summarize the relevant coverage and limitations.
