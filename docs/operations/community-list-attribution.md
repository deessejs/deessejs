# Community catalogue attribution diagnostic

## Purpose and evidence

This diagnostic records successful executions of the public community catalogue database read. It does not record incoming requests that fail before the database read completes.

The oRPC procedure awaits `core.templates.listCommunityTemplateCatalog()` before emitting the event. Core delegates directly to `listCommunityTemplateCatalogRows()`, which runs a Drizzle query against the application database. There is no cache in this procedure or Core call path. The API integration test uses PostgreSQL fixtures and checks that the successful `/templates/community/list` response emits the event. This supports the claim that an emitted event follows a successful database-backed operation. It does not prove which Neon branch the deployed `DATABASE_URL` targets or that a particular Neon compute remained active because of the operation.

## Output and caller classification

During an active window, one event contains the fixed message `community_list_database_read_succeeded`, the normal logger timestamp, and one fixed `callerContext` value:

- `validated_session`: the API's Better Auth middleware resolved a valid session for this request.
- `unknown`: no valid session was resolved. This includes the public web server, bots, monitors, internal jobs, anonymous app traffic, and invalid or absent sessions.

The session value is server-resolved context, not a caller-supplied label. It is not proof that the request came from the first-party app: another client with a valid session receives the same category. The API has no trusted existing signal to distinguish a server-side call from `apps/web` from an anonymous bot or job. Origin, referer, user-agent, cookies, client labels, and request identifiers are intentionally not logged. Do not interpret `unknown` as public web.

The event is emitted after the awaited Core database operation and before response mapping. A successful event therefore means the query completed even if a later response-mapping step fails. A request with no event may have missed the window, encountered a failed query, reached the per-process cap, or failed to write logs. Absence of an event alone does not identify which case occurred.

## Opt-in window and bounds

The diagnostic is off unless `DEESSE_COMMUNITY_LIST_DIAGNOSTIC_START_AT` is set to a canonical UTC timestamp in this form:

```text
2026-12-21T14:00:00.000Z
```

It emits only from the configured start through, but not including, start plus 30 minutes. Before a valid future start, it emits nothing. Missing, malformed, impossible, or expired timestamps produce no diagnostic event. The code does not extend the window or accept a configurable duration.

Each warm API process emits at most 256 events in that window. This bounds output per process, not across the Vercel fleet: cold starts create separate process budgets. The event has no request-specific fields beyond the normal timestamp and fixed session category. Logger errors are swallowed so they cannot fail or delay the catalogue operation intentionally.

## Correlation and limits

Filter the app project's Vercel runtime logs to the event message and configured UTC window. Use Vercel's request/invocation association, when available, to match the event to the `/api/v1/rpc/templates/community/list` request record. The emitted line contains no join ID. If Vercel does not associate runtime output with a request invocation, timestamps and route counts provide only aggregate correlation, not an exact request-to-event join.

Compare the event times with Neon primary active/idle transitions and existing compute metrics. Repeated events on the primary at intervals below the configured suspend inactivity threshold, followed by no other database activity, would be consistent with these operations preventing suspension. This diagnostic cannot prove exclusive causality: other queries, clients, or provider activity may keep the compute active, and database metrics without per-query attribution cannot establish which request caused a state transition.

## Test, activation, and rollback

The focused unit tests cover missing and invalid configuration, start and expiry boundaries, fixed labels, the per-process cap, and logger failure isolation. The API PostgreSQL integration test verifies that the successful community-list database path emits an event when the window is active. These tests run in GitHub CI only.

The pull request itself does not activate the diagnostic. A later operator-approved deployment can opt in by setting the start timestamp no more than 30 minutes before the intended capture. No production config change is part of this PR. To stop early, remove the variable from the deployed runtime configuration and redeploy through the normal approved process. If left set, code stops emitting at the fixed 30-minute expiry. Reverting the code removes the diagnostic entirely.

To validate scale-to-zero after attribution, first stop or avoid the confirmed recurring source under a separately approved action. Observe an actual Neon suspend, then an ordinary catalogue or publishing request wake the compute. Do not generate a production probe request. A suspend and subsequent normal wake, with publication visibility still within its existing freshness contract, is the success condition; this logging PR alone cannot establish that outcome.
