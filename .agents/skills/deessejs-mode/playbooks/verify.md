# Verify DeesseJS

Select evidence from the user-visible contract and risk. Read [verify-deessejs](../../verify-deessejs/SKILL.md), and use its feature map for local product journeys. Local App Agent and its operator guide own all environment setup and cleanup; do not restate or bypass them.

For documentation pages, follow the [Documentation playbook](documentation.md) Verify stage and its [independent review criteria](../../docs-workflow/references/information-architecture.md#independent-documentation-verification). Use the product journey setup only when the page's actual task requires replaying DeesseJS locally. A docs build or prose lint is a mechanical check, not reader proof.

Separate three outcomes: PR checks such as tests, lint, and typecheck; evidence that a real product journey works; and architecture review of boundaries and invariants. Choose only the relevant proof. Route high-impact state, race, retry, provisioning, or authorization properties to [formal verification creation](../../create-formal-verification-skill/SKILL.md) or [maintenance](../../maintain-formal-verification-skill/SKILL.md) when useful. Route broad indirect impact to [blast-radius](../../blast-radius/SKILL.md), and performance work to [benchmark-checklist](../../benchmark-checklist/SKILL.md). Skip unrelated skills and say why when the choice is material.

Record exact commands/actions, observations, artifacts, side effects, and limitations. If not executed, call the result inconclusive. Do not equate green CI with user-flow proof.
