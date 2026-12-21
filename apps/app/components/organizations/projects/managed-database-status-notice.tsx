import { Card, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { recoveryDateFormatter } from "@/components/organizations/projects/managed-database-detail-types"

export function DeletionStatusNotice({
  status,
  operationType,
  operationErrorCode,
  recoveryExpiresAt,
}: {
  status: string
  operationType: string | null | undefined
  operationErrorCode: string | null | undefined
  recoveryExpiresAt: string | null | undefined
}) {
  if (status === "deleted_recoverable") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Neon project deleted</CardTitle>
          <CardDescription>
            Its database contents are unavailable. You can restore the existing
            Neon project before the recovery window ends{" "}
            {recoveryExpiresAt
              ? recoveryDateFormatter.format(new Date(recoveryExpiresAt))
              : "the provider recovery window expires"}
            .
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (status === "deleting") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Neon project deletion is being reconciled</CardTitle>
          <CardDescription>
            Database access is disabled while DS checks the linked Neon project
            deletion status.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (status === "needs_reconciliation") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Database recovery needs verification</CardTitle>
          <CardDescription>
            <RestoreReconciliationDescription
              operationErrorCode={operationErrorCode}
            />
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (status === "provisioning" && operationType === "restore") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Database restore is being verified</CardTitle>
          <CardDescription>
            Database access stays disabled until DS confirms the saved runtime
            and migration connections work. If this remains in progress for
            more than five minutes, use Check restore status to reconcile the
            existing project.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (status === "deleted") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Neon recovery period expired</CardTitle>
          <CardDescription>
            This mapped Neon project can no longer be recovered. The DS
            database record is retained, and no replacement project was created.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return null
}

function RestoreReconciliationDescription({
  operationErrorCode,
}: {
  operationErrorCode: string | null | undefined
}) {
  if (operationErrorCode === "recovery_expired_uncertain") {
    return (
      <>
        The recovery window expired while the restore outcome was uncertain.
        DS checked the mapped Neon project, but it is not confirmed active.
        Contact support to reconcile this existing project.
      </>
    )
  }
  if (
    operationErrorCode === "manual_reconciliation" ||
    operationErrorCode === "restore_post_uncertain"
  ) {
    return (
      <>
        Neon could not confirm the project&apos;s recovery state. Check the
        mapped project in Neon. If it is active, refresh this page so DS can
        verify its saved connections. If it is still listed as deleted and
        recoverable, retry here. Contact support if it is missing, expired, or
        its state is unclear.
      </>
    )
  }
  return (
    <>
      Database access stays disabled while DS checks the existing Neon project
      and its saved connections.
    </>
  )
}
