# API client

An API is the interface a server exposes so another program can request data or ask the server to perform an action. This folder contains the CLI side of that connection. It sends requests to the DeesseJS application and turns the replies into data that command handlers can use.

The server-side routes live in `packages/api`, and shared request and response contracts live in `packages/contracts`. When a change affects what the CLI sends or receives, those are useful places to trace the other side of the interface.

## How a request flows

For example, `deessejs template list` is registered by `src/index.ts`, handled by `commands/list.ts`, and calls `fetchTemplates` from `index.ts` in this folder. That function uses the typed client, validates returned data against shared contracts, and uses the response cache when appropriate.

Organization commands follow a similar path through `commands/organization.ts` and `organizations.ts`. Protected operations use the saved session token to authenticate requests.

## Files

| File | Role |
| --- | --- |
| `client.ts` | Creates the typed oRPC client and resolves the API base URL. It also creates authenticated clients for protected server procedures. |
| `index.ts` | Exposes template and block lookup functions. It validates server responses and connects template reads to the response cache and best-effort version warning. |
| `organizations.ts` | Wraps organization operations such as listing organizations, reading the active organization, and selecting one. |
| `self-version.ts` | Reads the CLI's own version, which commands use for version reporting and update checks. |

## Where to look

- Change how a server connection is built in `client.ts`.
- Change template lookup or response validation in `index.ts`.
- Change organization API operations in `organizations.ts`.
- Change the shape of shared server data by checking the relevant contract in `packages/contracts` alongside the API route in `packages/api`.
