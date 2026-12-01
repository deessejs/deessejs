# CLI authentication

This folder implements the authentication machinery used by commands that need a signed-in user. The user approves a device login in a browser. The CLI then stores the resulting session token locally and attaches it to protected requests.

## Device login

The user runs `deessejs auth login`. The flow requests a one-time device code and verification URL, displays them, and polls the server while the user approves the request. Approval returns a session token and user identity; denial or expiration becomes a clear CLI error.

The login command that presents this flow is in `src/commands/auth/login.ts`. The code here handles the device protocol and session mechanics.

## Session and authenticated requests

The session is stored in `~/.deessejs/auth.json`. Commands can read the stored user and token, remove the session during logout, and make authenticated requests without passing the token as ordinary command data.

| File | Role |
| --- | --- |
| `flow/device-flow.ts` | Requests the device code and polls until approval, denial, or expiration. |
| `flow/open-verification-url.ts` | Tries to open the verification page in the user's browser. |
| `flow/polling-errors.ts` | Converts server polling responses into the CLI's authentication errors. |
| `store/store.ts` | Reads, writes, and removes the local session. |
| `store/bearer-fetch.ts` | Adds the saved session token to authenticated HTTP requests. |
| `store/better-auth-client.ts` | Creates the Better Auth client configured for the DeesseJS server. |

Organization selection is handled separately by `src/api/organizations.ts`. A valid login provides the identity used for protected requests; the selected organization is its own piece of CLI context.
