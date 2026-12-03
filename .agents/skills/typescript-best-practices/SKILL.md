---
name: typescript-best-practices
description: TypeScript best practices for creating, editing, or reviewing DeesseJS `.ts` and `.tsx` files, grounded in the owning workspace's compiler settings, runtime, and schemas.
---

# TypeScript best practices

Read this skill for `.ts` and `.tsx` implementation or review. Check root `AGENTS.md`, the owning workspace guide, its `tsconfig.json`, and the current TypeScript version in the workspace catalog and lockfile before relying on version-specific behavior.

## Model values and states

- Use explicit domain types where they clarify an API or state transition. Model genuinely distinct states with a discriminant when it makes invalid combinations harder to express. Do not add a union or wrapper for a simple value that already has a clear type.
- Represent closed sets with literal unions or the owning runtime schema's enum. Use exhaustive handling when every case must be covered, and make the unhandled case visible to TypeScript. Do not add exhaustive-switch scaffolding where a default or partial mapping is intentional.
- Use `satisfies` when a static object or mapping must meet an existing contract while keeping its specific inferred values. It is an option for a real constraint, not a required annotation on every object.

## Validate boundaries and share schemas

- Treat untrusted boundary data as `unknown` until validated. Parse JSON, HTTP, and file contents before relying on their shape. Validate environment variables and form inputs with the schemas owned by their workspace. Caught errors are `unknown` under the shared compiler preset and must be narrowed before use.
- Follow the repository's boundary owner. Environment variables, wire payloads, and form inputs use Zod; the shared schemas in `packages/contracts` define wire shapes. Derive TypeScript types from the schema with `z.infer` instead of maintaining duplicate shape declarations.
- Preserve existing runtime validation and compatibility semantics. A TypeScript annotation alone does not validate external data. Avoid widening validated values back to `any` or unstructured records.

## Work with the repository's strict configuration

The shared base preset enables strict checking, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `useUnknownInCatchVariables`, `verbatimModuleSyntax`, `isolatedModules`, and `noFallthroughCasesInSwitch`. Fix the value or model the actual case instead of loosening a compiler option to hide an error. In particular, account for possibly missing indexed values, distinguish an omitted optional field from a present `undefined` where the contract requires it, and narrow caught errors.

NodeNext workspaces use ESM and explicit `.js` extensions on relative imports. Use `import type` for type-only dependencies under `verbatimModuleSyntax`. Follow the owning preset for Next.js or other bundler-managed workspaces rather than copying options between workspaces.

## Type assertions

Prefer validation and control-flow narrowing to casts. Before an assertion, identify the concrete runtime or library invariant that proves the value has the asserted type, and keep the assertion as narrow as possible. Do not use assertions to silence a mismatch or skip parsing an external value. Non-null assertions also need a verified local invariant. The root lint workflow checks shipped TypeScript for unsafe assertions and non-null assertions; this is not a blanket claim that every type assertion is forbidden.

## Verification

Run the owning workspace's typecheck and focused tests when relevant. Treat the compiler, schemas, and lint output as evidence about the code that was checked; do not claim that types validate runtime data unless a runtime schema or check does so.
