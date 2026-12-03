# Public CLI template list

**Status:** Candidate, unverified in this task.

## Feature and subfeatures

Request and display the public template catalog through the CLI.

## User entry and source

The command is `apps/cli/src/commands/template/list.ts`.

## Drive in DeesseJS

Use Local App Agent's documented `pnpm dev:agent cli -- template list` command after verifying its local app readiness.

## Observable proof and side effects

Record the command exit status and returned template identifiers/count. The call is read-only, though the CLI may populate its private local cache and metadata enrichment may make anonymous external GitHub reads.

## Limits and prerequisites

An existing private CLI cache can make results stale; the namespaced command has no `--refresh` option. Distinguish stale cache behavior from a current server response.
