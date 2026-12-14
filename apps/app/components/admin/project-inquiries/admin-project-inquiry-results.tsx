"use client"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  projectTypeLabels,
  statusLabels,
  formatInquiryDate,
} from "@/components/admin/project-inquiries/admin-project-inquiry-labels"
import type {
  InquiryStatus,
  useProjectInquiries,
} from "@/hooks/admin/use-project-inquiries"

export function AdminProjectInquiryResults({
  query,
  offset,
  onOffsetChange,
  onSelectInquiry,
}: {
  query: ReturnType<typeof useProjectInquiries>
  offset: number
  onOffsetChange: (offset: number) => void
  onSelectInquiry: (id: string) => void
}) {
  if (query.isPending) {
    return (
      <div
        className="flex min-h-48 items-center justify-center rounded-lg border"
        role="status"
      >
        <p className="text-sm text-muted-foreground">
          Loading project inquiries…
        </p>
      </div>
    )
  }
  if (query.isError) {
    return (
      <section
        className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-destructive/50 p-6 text-center"
        role="alert"
      >
        <h3 className="font-semibold">Could not load project inquiries</h3>
        <p className="text-sm text-muted-foreground">
          Check your connection and try again.
        </p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </section>
    )
  }
  if (query.data.inquiries.length === 0) {
    return (
      <section className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-16 text-center">
        <h3 className="text-lg font-semibold">No inquiries found</h3>
        <p className="max-w-md text-sm text-muted-foreground">
          {query.data.nextOffset === null && offset === 0
            ? "New project inquiries will appear here."
            : "No inquiries match these filters. Try changing or clearing them."}
        </p>
      </section>
    )
  }

  return (
    <>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[700px] text-left text-sm">
          <caption className="sr-only">Project inquiry inbox</caption>
          <thead className="border-b bg-muted/50 text-muted-foreground">
            <tr>
              <th scope="col" className="h-11 px-4 font-medium">
                Contact
              </th>
              <th scope="col" className="h-11 px-4 font-medium">
                Project types
              </th>
              <th scope="col" className="h-11 px-4 font-medium">
                Status
              </th>
              <th scope="col" className="h-11 px-4 font-medium">
                Received
              </th>
              <th scope="col" className="h-11 px-4 font-medium">
                <span className="sr-only">Open inquiry</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {query.data.inquiries.map((inquiry) => (
              <tr key={inquiry.id}>
                <td className="px-4 py-3">
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto min-h-11 flex-col items-start justify-center px-0 text-left"
                    onClick={() => onSelectInquiry(inquiry.id)}
                  >
                    <span className="font-medium text-foreground">
                      {inquiry.fullName}
                    </span>
                    <span className="text-muted-foreground">
                      {inquiry.workEmail}
                    </span>
                  </Button>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {inquiry.projectTypes
                    .map((type) => projectTypeLabels[type])
                    .join(", ")}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={inquiry.status} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                  {formatInquiryDate(inquiry.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onSelectInquiry(inquiry.id)}
                  >
                    View
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav
        aria-label="Inquiry pages"
        className="flex items-center justify-between"
      >
        <p className="text-sm text-muted-foreground">
          Showing {offset + 1}–{offset + query.data.inquiries.length}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={offset === 0 || query.isFetching}
            onClick={() => onOffsetChange(Math.max(0, offset - 25))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            disabled={query.data.nextOffset === null || query.isFetching}
            onClick={() => onOffsetChange(query.data.nextOffset ?? offset)}
          >
            Next
          </Button>
        </div>
      </nav>
    </>
  )
}

function StatusBadge({ status }: { status: InquiryStatus }) {
  return (
    <Badge variant={status === "new" ? "default" : "secondary"}>
      {statusLabels[status]}
    </Badge>
  )
}
