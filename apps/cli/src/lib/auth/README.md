# CLI authentication

`commands/auth/login.ts` starts the device authorization flow implemented here. After browser approval, this code saves the session used by organization commands and other protected API requests.

## Login and session use

1. `flow/device-flow.ts` requests a device code and polls until the user approves, denies, or the code expires.
2. `flow/open-verification-url.ts` opens the verification page when requested by the login command.
3. The approved token and user identity are saved to `~/.deessejs/auth.json` by `store/store.ts`.
4. `store/bearer-fetch.ts` attaches the saved token to authenticated requests.

`commands/auth/status.ts` validates and displays the saved session. `commands/auth/logout.ts` asks the server to sign out and clears the local token, including when server sign-out cannot be confirmed.

## Files

| File | Role |
| --- | --- |
| `flow/device-flow.ts` | Requests the device code, polls for approval, and returns the session identity. |
| `flow/open-verification-url.ts` | Opens the verification page in the user's browser. |
| `flow/polling-errors.ts` | Maps device-flow responses to the CLI's denied and expired errors. |
| `store/store.ts` | Reads, writes, validates, and removes the local session. |
| `store/bearer-fetch.ts` | Adds the session token to protected HTTP requests. |
| `store/better-auth-client.ts` | Configures the Better Auth client for the DeesseJS server. |

The selected organization is stored separately from this login session. Its read and update operations are in `../../api/organizations.ts`.
