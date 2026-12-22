# Automated database migrations

The `Database migrations` workflow applies the full committed Drizzle migration chain after trusted pushes to `staging` and `main`. PRs and workflow dispatches do not receive production or staging credentials. Each job checks that its commit is the current branch tip, verifies the direct Neon endpoint ID, runs `drizzle-kit migrate`, and checks the branch tip again before its check succeeds.

The `Migrate staging` and `Migrate production` check names are stable. GitHub attaches each check run to the triggering commit. A failed or superseded run cannot satisfy a Vercel check for another commit.

## One-time GitHub setup

Configure these GitHub Environments before enabling the matching branch flow:

| Environment | Deployment branch | Secret | Neon target |
| --- | --- | --- | --- |
| `database-staging` | `staging` | `DATABASE_URL` | Endpoint `ep-bold-sea-bn4q7hpd`, branch `br-little-art-bnw3uu0c` |
| `database-production` | `main` | `DATABASE_URL` | Endpoint `ep-shiny-paper-bngpkp5h`, branch `br-round-recipe-bnvk2x2d` |

Set each secret to a direct, unpooled PostgreSQL URL for its listed endpoint. Use a dedicated migration role with only the DDL and migration-journal privileges required by the committed chain. Do not reuse the pooled application role or the other environment's credential. Keep the environment branch restriction to the listed branch. Do not configure required reviewers: routine migration runs start automatically after the reviewed PR is merged.

Do not put either URL in repository secrets, workflow files, variables, logs, PRs, or local development configuration. The previous repository-level `STAGING_DATABASE_URL` is no longer read by this workflow. Remove it after `database-staging` has been populated and the first trusted run succeeds.

The workflow only validates the endpoint ID in the URL. The endpoint-to-Neon-branch mapping above must be verified by the operator when creating the secret. No workflow connects to the live endpoint to discover its branch.

## Vercel production promotion gate

Vercel builds production deployments before applying Deployment Checks. Configure the `app` Vercel project to require the GitHub check named `Migrate production` before production-domain promotion. Configure equivalent checks for other Vercel projects only if they use the same production database and the exact behavior is verified for each project. The check run is emitted on the exact GitHub commit by this workflow.

This repository does not configure Vercel projects, and no existing staging/custom-environment gate was verified. Do not claim staging promotion is gated by this workflow. Add separate deployment orchestration only if staging needs a gate that the current Vercel integration cannot provide.

The native Vercel check delays alias promotion, not the initial build. Keep migrations backward compatible with the application version already running and with the new application version during build and promotion. Current CI builds `apps/app` with `DATABASE_URL` absent and does not prove Vercel build-time compatibility against either Neon branch. Before enabling the production check, verify the Vercel project's build-time database behavior. If a future change requires the new schema during build, the delivery order needs explicit deploy-before orchestration and must be designed separately.

## Migration authoring and rollout

Squawk runs on new migration SQL in PR CI. The PR workflow rejects edits or deletions of existing migration SQL and journal entries. Keep schema changes backward compatible using an expand and contract sequence:

1. Add nullable or otherwise compatible schema in a reviewed migration.
2. Deploy code that can use both old and new representations, then backfill through a separately planned bounded operation when needed.
3. Switch reads and writes in a later reviewed deployment.
4. Remove obsolete schema only in a separately planned migration after old application versions and rollback windows have passed.

Squawk catches known unsafe SQL patterns. It cannot prove application compatibility or data semantics, so the PR still needs review of the generated SQL and its compatibility with old and new application versions. Destructive cleanup must not be bundled into the routine migration that introduces its replacement.

The migration workflow always runs Drizzle Kit, including on a commit with no new migration. Drizzle's journal records completed migrations and prevents reapplying those entries; it does not make arbitrary SQL safe to replay. This avoids skipping a commit based on a missing or stale success marker and may wake a suspended Neon compute on a no-op run.

## Ordering, failure, and recovery

GitHub concurrency is separated by branch, uses `queue: max`, and never cancels an in-progress migration. If a queued run starts after a newer push, its exact-tip check fails before it connects. The newest run applies the full migration history. A run superseded during migration fails its final tip check, so it cannot unlock deployment for its old commit.

Migration connections set a 5 second PostgreSQL `lock_timeout` and a 10 minute `statement_timeout`. The job and migration step also have bounded GitHub timeouts. A lock timeout or SQL failure is reported by the migration step. Inspect the failed action at the exact commit, confirm the expected endpoint using the sanitized validation result, and inspect Neon activity through the normal operator console. Never copy a connection URL into an issue or log.

There is no automatic SQL rollback, database restore, or retry loop. Drizzle records a migration only after it succeeds. After diagnosing a failed migration, use a new reviewed forward fix when SQL or partial external effects require it, then rerun the failed GitHub job or push the corrective commit. Verify the journal and schema state before retrying any statement whose effects may not have been transactional. Application rollback does not roll back database changes.

The disposable PostgreSQL CI job covers applying the base branch history, upgrading to the PR chain, retrying it, replaying the older base chain after the upgrade, and two concurrent no-op retries. It verifies the journal row count and separately checks that malformed SQL fails transactionally and succeeds after correction. Guard tests cover missing/malformed URLs, wrong and pooled endpoints, and stale/reordered commits. Initial live DDL remains serialized by GitHub concurrency. CI does not launch simultaneous first-time DDL against a shared Neon database.

## Safe activation order

1. Add the environment secrets and branch restrictions above. Do not change Neon access or production firewall settings as part of workflow activation.
2. Merge the reviewed workflow and CI changes to staging. Confirm the exact staging check passes against the expected disposable CI behavior and the staging run targets only its configured endpoint.
3. Configure the production environment secret and Vercel production Deployment Check before the workflow reaches `main`.
4. Verify Vercel's build-time compatibility behavior for the `app` project before requiring promotion checks.
5. Promote through the normal reviewed release process. The production migration check must pass on that exact SHA before Vercel promotes the deployment.

## References

- [Neon Drizzle guide](https://neon.com/docs/guides/drizzle)
- [Drizzle Kit migrate](https://orm.drizzle.team/docs/drizzle-kit-migrate)
- [GitHub Actions workflow syntax and concurrency](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)
- [GitHub environments and deployment controls](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/control-deployments)
- [Vercel Deployment Checks](https://vercel.com/docs/deployment-checks)
- [GitLab database migration downtime guidance](https://docs.gitlab.com/development/database/avoiding_downtime_in_migrations/)
- [Benchling automated PostgreSQL migrations](https://benchling.engineering/move-fast-and-migrate-things-how-we-automated-migrations-in-postgres-d60aba0fc3d4)
- [Squawk safe migrations](https://github.com/sbdchd/squawk/blob/master/docs/docs/safe_migrations.md)
