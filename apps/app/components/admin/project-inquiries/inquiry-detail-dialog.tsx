"use client"

import Link from "next/link"
import { useState } from "react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { INQUIRY_STATUSES, useProjectInquiry, type InquiryStatus, type ProjectInquiry } from "@/hooks/admin/use-project-inquiries"
import { formatDate, projectTypeLabels, statusLabels } from "./inquiry-display-data.js"

export function InquiryDetailDialog({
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
