"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Label } from "@workspace/ui/components/label"
import { Checkbox } from "@workspace/ui/components/checkbox"

const PUBLICATION_SUBMIT_FAILURE =
  "The publication request could not be submitted. Try again."

export function RequestTemplatePublicationDialog({
  open,
  onOpenChange,
  template,
  onSubmit,
  onSubmitted,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  template: { id: string; name: string; license: string } | null
  onSubmit: (templateId: string) => Promise<void>
  onSubmitted: () => void
}) {
  const [confirmed, setConfirmed] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  function handleOpenChange(next: boolean) {
    if (!next && !submitting) {
      setConfirmed(false)
      setFailure(null)
    }
    onOpenChange(next)
  }

  async function submit() {
    if (!template || !confirmed) return
    setFailure(null)
    setSubmitting(true)
    try {
      await onSubmit(template.id)
      setConfirmed(false)
      setFailure(null)
      onOpenChange(false)
      onSubmitted()
    } catch (error) {
      setFailure(
        error instanceof Error ? error.message : PUBLICATION_SUBMIT_FAILURE
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request public review</DialogTitle>
          <DialogDescription>
            The reviewed name, description, license, README, and GitHub commit
            will be frozen. If approved, this revision will appear in the
            community catalog and remain pinned to this commit.
          </DialogDescription>
        </DialogHeader>
        {template ? (
          <div className="flex flex-col gap-4">
            <dl className="grid gap-1 rounded-md border p-3 text-sm">
              <dt className="font-medium">{template.name}</dt>
              <dd className="text-muted-foreground">
                License: {template.license || "Not detected"}
              </dd>
            </dl>
            <div className="flex items-start gap-3">
              <Checkbox
                id="publication-rights-confirmation"
                checked={confirmed}
                onCheckedChange={(checked) => setConfirmed(checked === true)}
                className="mt-1"
              />
              <Label
                htmlFor="publication-rights-confirmation"
                className="text-sm leading-5"
              >
                I confirm that this organization may publish the repository
                contents under the displayed license.
              </Label>
            </div>
            {failure ? (
              <p className="text-sm text-destructive" role="alert">
                {failure}
              </p>
            ) : null}
          </div>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void submit()}
            disabled={!template || !confirmed || submitting}
          >
            {submitting ? "Submitting…" : "Submit for review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
