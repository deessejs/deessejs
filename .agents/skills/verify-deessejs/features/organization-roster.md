# Organization roster and invitations

**Status:** Candidate, unverified in this task.

## Feature and subfeatures

View the current organization and roster, inspect roles, and inspect invitation controls.

## User entry and source

Open the seeded organization member settings route. Relevant code includes `apps/app/app/(protected)/organizations/page.tsx` and `apps/app/app/(protected)/(workspace)/[organization_slug]/settings/members/page.tsx`.

## Drive in DeesseJS

Follow Local App Agent's real login and settled-browser-page procedure for the seeded organization. Do not repeat its setup or mutate fixture membership as part of this read journey.

## Observable proof and side effects

Record the visible organization, roster roles, invitation state, settled relevant requests, and browser errors. This inspection should not change server data.

## Limits and prerequisites

Requires the worktree's seeded organization and suitable fixture account. The current UI does not provide member removal; do not report that action as supported.
