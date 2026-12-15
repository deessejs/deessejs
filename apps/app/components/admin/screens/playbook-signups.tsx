"use client"

import { Button } from "@workspace/ui/components/button"
import type { usePlaybookSignups } from "@/hooks/admin/use-playbook-signups"

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
})

const statusLabels = {
  pending: "Pending or interrupted",
  accepted: "Transport accepted",
  failed: "Rejected",
  unknown: "Unknown outcome",
} as const

function consentLabel(consent: boolean | null) {
  if (consent === null) return "Not provided"
  return consent ? "Yes" : "No"
}

export function PlaybookSignupsScreen({
  signups,
  offset,
  onOffsetChange,
}: {
  signups: ReturnType<typeof usePlaybookSignups>
  offset: number
  onOffsetChange: (offset: number) => void
}) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Playbook signups</h1>
        <p className="text-sm text-muted-foreground">
          Provider acceptance does not confirm inbox delivery. Pending records
          may have been interrupted before an outcome was saved.
        </p>
        <p className="text-sm text-muted-foreground">
          Requests continue to receive the PDF during database outages, but
          those requests are not recorded in this history.
        </p>
      </header>

      {signups.isPending ? (
        <div
          className="flex min-h-48 items-center justify-center rounded-lg border"
          role="status"
        >
          <p className="text-sm text-muted-foreground">
            Loading playbook signups…
          </p>
        </div>
      ) : signups.isError ? (
        <section
          className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-destructive/50 p-6 text-center"
          role="alert"
        >
          <h2 className="font-semibold">Could not load playbook signups</h2>
          <p className="text-sm text-muted-foreground">
            Check your connection and try again.
          </p>
          <Button variant="outline" onClick={() => void signups.refetch()}>
            Try again
          </Button>
        </section>
      ) : signups.data.signups.length === 0 ? (
        <section className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-16 text-center">
          <h2 className="text-lg font-semibold">No signups recorded</h2>
          <p className="text-sm text-muted-foreground">
            New requests will appear here when the database is available.
          </p>
        </section>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">Playbook signup history</caption>
            <thead className="border-b bg-muted/50 text-muted-foreground">
              <tr>
                <th scope="col" className="h-11 px-4 font-medium">
                  Submitted
                </th>
                <th scope="col" className="h-11 px-4 font-medium">
                  Email
                </th>
                <th scope="col" className="h-11 px-4 font-medium">
                  Marketing consent
                </th>
                <th scope="col" className="h-11 px-4 font-medium">
                  PDF email status
                </th>
                <th scope="col" className="h-11 px-4 font-medium">
                  Request ID
                </th>
              </tr>
            </thead>
            <tbody>
              {signups.data.signups.map((signup) => (
                <tr key={signup.id} className="border-b last:border-0">
                  <td className="px-4 py-3 whitespace-nowrap">
                    {dateFormatter.format(new Date(signup.submittedAt))} UTC
                  </td>
                  <td className="px-4 py-3">{signup.email}</td>
                  <td className="px-4 py-3">
                    {consentLabel(signup.consentMarketing)}
                  </td>
                  <td className="px-4 py-3">
                    <span>{statusLabels[signup.emailStatus]}</span>
                    {signup.providerEmailId ? (
                      <span className="block text-xs text-muted-foreground">
                        Provider ID: {signup.providerEmailId}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {signup.requestId}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <nav
        aria-label="Playbook signup pages"
        className="flex justify-end gap-2"
      >
        <Button
          variant="outline"
          disabled={offset === 0 || signups.isPending}
          onClick={() => onOffsetChange(Math.max(0, offset - 25))}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          disabled={!signups.data?.nextOffset || signups.isPending}
          onClick={() => {
            if (
              signups.data?.nextOffset !== null &&
              signups.data?.nextOffset !== undefined
            ) {
              onOffsetChange(signups.data.nextOffset)
            }
          }}
        >
          Next
        </Button>
      </nav>
    </div>
  )
}
