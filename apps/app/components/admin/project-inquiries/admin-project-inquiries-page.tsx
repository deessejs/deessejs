"use client"

import Link from "next/link"
import { useState } from "react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  INQUIRY_PROJECT_TYPES,
  INQUIRY_STATUSES,
  type InquiryProjectType,
  type InquiryStatus,
  type ProjectInquiry,
  useProjectInquiry,
  useProjectInquiries,
  useUpdateProjectInquiryStatus,
} from "@/hooks/admin/use-project-inquiries"

const statusLabels: Record<InquiryStatus, string> = {
  new: "New",
  in_review: "In review",
  qualified: "Qualified",
  closed: "Closed",
  spam: "Spam",
}

const projectTypeLabels: Record<InquiryProjectType, string> = {
  mobile_app: "Mobile app",
  saas: "SaaS",
  api: "API",
  package_sdk: "Package / SDK",
  mcp_integration: "MCP integration",
  other: "Other / not sure",
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
})

function formatDate(value: string) {
  return `${dateFormatter.format(new Date(value))} UTC`
}

export function AdminProjectInquiriesPage() {
  const [status, setStatus] = useState<InquiryStatus | "all">("all")
  const [projectType, setProjectType] = useState<InquiryProjectType | "all">(
    "all"
  )
  const [offset, setOffset] = useState(0)
  const [selectedId, setSelectedId] = useState<string>()
  const inquiries = useProjectInquiries(status, projectType, offset)
  const updateStatus = useUpdateProjectInquiryStatus()

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Project inquiries</h1>
        <p className="text-sm text-muted-foreground">
          Review and track requests submitted by prospective customers.
        </p>
      </header>
      <InquiryFilters
        status={status}
        projectType={projectType}
        onStatusChange={(value) => {
          setStatus(value)
          setOffset(0)
        }}
        onProjectTypeChange={(value) => {
          setProjectType(value)
          setOffset(0)
        }}
      />
      <InquiryResults
        query={inquiries}
        offset={offset}
        onOffsetChange={setOffset}
        onSelect={setSelectedId}
      />
      <InquiryDetailDialog
        id={selectedId}
        onOpenChange={(open) => !open && setSelectedId(undefined)}
        onStatusChange={async (id, nextStatus) => {
          try {
            await updateStatus.mutateAsync({ id, status: nextStatus })
          } catch {
            // The mutation error is rendered in the detail dialog.
          }
        }}
        isUpdating={updateStatus.isPending}
        updateFailed={updateStatus.isError}
      />
    </div>
  )
}

function InquiryFilters({
  status,
  projectType,
  onStatusChange,
  onProjectTypeChange,
}: {
  status: InquiryStatus | "all"
  projectType: InquiryProjectType | "all"
  onStatusChange: (value: InquiryStatus | "all") => void
  onProjectTypeChange: (value: InquiryProjectType | "all") => void
}) {
  return (
    <section
      aria-label="Inquiry filters"
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
    >
      <div className="grid gap-2">
        <Label htmlFor="inquiry-status-filter">Status</Label>
        <Select
          value={status}
          onValueChange={(value) =>
            onStatusChange(value as InquiryStatus | "all")
          }
        >
          <SelectTrigger id="inquiry-status-filter" className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {INQUIRY_STATUSES.map((item) => (
              <SelectItem key={item} value={item}>
                {statusLabels[item]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="inquiry-project-type-filter">Project type</Label>
        <Select
          value={projectType}
          onValueChange={(value) =>
            onProjectTypeChange(value as InquiryProjectType | "all")
          }
        >
          <SelectTrigger
            id="inquiry-project-type-filter"
            className="w-full sm:w-56"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All project types</SelectItem>
            {INQUIRY_PROJECT_TYPES.map((item) => (
              <SelectItem key={item} value={item}>
                {projectTypeLabels[item]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </section>
  )
}

function InquiryResults({
  query,
  offset,
  onOffsetChange,
  onSelect,
}: {
  query: ReturnType<typeof useProjectInquiries>
  offset: number
  onOffsetChange: (offset: number) => void
  onSelect: (id: string) => void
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
        <h2 className="font-semibold">Could not load project inquiries</h2>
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
        <h2 className="text-lg font-semibold">No inquiries found</h2>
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
                    onClick={() => onSelect(inquiry.id)}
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
                  {formatDate(inquiry.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onSelect(inquiry.id)}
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

function InquiryDetailDialog({
  id,
  onOpenChange,
  onStatusChange,
  isUpdating,
  updateFailed,
}: {
  id: string | undefined
  onOpenChange: (open: boolean) => void
  onStatusChange: (id: string, status: InquiryStatus) => Promise<void>
  isUpdating: boolean
  updateFailed: boolean
}) {
  const query = useProjectInquiry(id)

  return (
    <Dialog open={id !== undefined} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Project inquiry details</DialogTitle>
          <DialogDescription>
            Contact information and request details are visible to
            administrators only.
          </DialogDescription>
        </DialogHeader>
        {query.isPending ? (
          <p
            className="py-8 text-center text-sm text-muted-foreground"
            role="status"
          >
            Loading inquiry details…
          </p>
        ) : query.isError ? (
          <div className="grid gap-3" role="alert">
            <p className="text-sm text-destructive">
              Could not load this inquiry.
            </p>
            <Button variant="outline" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </div>
        ) : query.data ? (
          <InquiryDetail
            inquiry={query.data}
            onStatusChange={onStatusChange}
            isUpdating={isUpdating}
            updateFailed={updateFailed}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function InquiryDetail({
  inquiry,
  onStatusChange,
  isUpdating,
  updateFailed,
}: {
  inquiry: ProjectInquiry
  onStatusChange: (id: string, status: InquiryStatus) => Promise<void>
  isUpdating: boolean
  updateFailed: boolean
}) {
  return (
    <div className="grid gap-6">
      <section className="grid gap-4 sm:grid-cols-2">
        <Detail label="Name">{inquiry.fullName}</Detail>
        <Detail label="Work email">
          <Link
            className="underline underline-offset-4"
            href={`mailto:${inquiry.workEmail}`}
          >
            {inquiry.workEmail}
          </Link>
        </Detail>
        <Detail label="Project types">
          <div className="flex flex-wrap gap-2">
            {inquiry.projectTypes.map((type) => (
              <Badge key={type} variant="secondary">
                {projectTypeLabels[type]}
              </Badge>
            ))}
          </div>
        </Detail>
        <Detail label="Status">
          <Select
            value={inquiry.status}
            onValueChange={(value) =>
              void onStatusChange(inquiry.id, value as InquiryStatus)
            }
            disabled={isUpdating}
          >
            <SelectTrigger
              aria-label="Update inquiry status"
              className="w-full sm:max-w-56"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INQUIRY_STATUSES.map((item) => (
                <SelectItem key={item} value={item}>
                  {statusLabels[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {updateFailed ? (
            <p className="mt-2 text-sm text-destructive" role="alert">
              Status could not be saved. Try again.
            </p>
          ) : null}
        </Detail>
      </section>
      <CompanyDetails inquiry={inquiry} />
      <Detail label="Message">
        <p className="rounded-md bg-muted/50 p-3 break-words whitespace-pre-wrap">
          {inquiry.message}
        </p>
      </Detail>
      <section className="grid gap-3 border-t pt-4 text-sm sm:grid-cols-2">
        <Detail label="Received">{formatDate(inquiry.createdAt)}</Detail>
        <Detail label="Last updated">{formatDate(inquiry.updatedAt)}</Detail>
        <Detail label="Status updated">
          {formatDate(inquiry.statusUpdatedAt)}
        </Detail>
      </section>
    </div>
  )
}

function CompanyDetails({ inquiry }: { inquiry: ProjectInquiry }) {
  if (!inquiry.companyName && !inquiry.companySize && !inquiry.companyWebsite) {
    return null
  }
  return (
    <section className="grid gap-4 border-t pt-4 sm:grid-cols-2">
      <h3 className="font-semibold sm:col-span-2">Company</h3>
      {inquiry.companyName ? (
        <Detail label="Name">{inquiry.companyName}</Detail>
      ) : null}
      {inquiry.companySize ? (
        <Detail label="Size">{inquiry.companySize}</Detail>
      ) : null}
      {inquiry.companyWebsite ? (
        <Detail label="Website">
          <Link
            className="break-all underline underline-offset-4"
            href={inquiry.companyWebsite}
            target="_blank"
            rel="noreferrer"
          >
            {inquiry.companyWebsite}
          </Link>
        </Detail>
      ) : null}
    </section>
  )
}

function Detail({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <p className="text-sm font-medium">{label}</p>
      <div className="min-w-0 text-sm text-muted-foreground">{children}</div>
    </div>
  )
}

function StatusBadge({ status }: { status: InquiryStatus }) {
  return (
    <Badge variant={status === "new" ? "default" : "secondary"}>
      {statusLabels[status]}
    </Badge>
  )
}
