# API client

The command handlers use `api/` to read data from and send actions to the DeesseJS application. This folder contains the CLI client code; the server routes are in `packages/api`, and the shared request and response contracts are in `packages/contracts`.

## Template lookup

For `deessejs template list`, `commands/list.ts` calls `fetchTemplates` from `index.ts` here. `client.ts` provides the typed oRPC connection, while `index.ts` validates the returned template data against shared contracts and reads or updates the response cache.

`deessejs template info` uses the same API module for targeted template details. The module also exposes block lookup used by block commands.

## Organization requests

`commands/organization.ts` calls the organization functions in `organizations.ts`. These requests use the session stored by `src/lib/auth/store/` for listing organizations and reading or setting the active organization.

## Files

| File | Role |
| --- | --- |
| `client.ts` | Resolves `DEESSEJS_API_URL` and creates the typed oRPC client, including an authenticated client for protected procedures. |
| `index.ts` | Fetches template lists and details, resolves official block data, validates responses, and connects template reads to cache and version checks. |
| `organizations.ts` | Lists organizations, reads the active organization, and updates the active organization through authenticated requests. |
| `self-version.ts` | Reads the CLI's bundled version for `--version` and self-update checks. |

## Where to change behavior

- API base URL, retry policy, or oRPC headers: `client.ts`.
- Template response handling and cache use: `index.ts`.
- Organization endpoints and response parsing: `organizations.ts`.
- Data shapes shared with the web app or server: check the relevant contract in `packages/contracts` and route in `packages/api`.
