"use client"

import { client } from "@/lib/client"
import { useState } from "react"
import { ORPCError } from "@orpc/client"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"

import { genericFailure, refusals } from "./create-organization-template-form.js"
import { OrganizationTemplateFields } from "./organization-template-fields.js"
import { useOrganizationTemplateForm } from "./use-organization-template-form.js"
import { repositoryUrlForSource } from "@/lib/template-source-form"

export function CreateOrganizationTemplateDialog({
  open,
  onOpenChange,
  organizationSlug,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  organizationSlug: string
  onCreated: () => void
}) {
  const [failure, setFailure] = useState<string | null>(null)
  const form = useOrganizationTemplateForm(async (value) => {
      setFailure(null)
      try {
        await client.rpc.organization.templates.create({
          organizationSlug,
          sourceType: value.sourceType,
          ...repositoryUrlForSource(value.sourceType, value.repositoryUrl),
          slug: value.slug,
          name: value.name,
          descriptionOverride: value.descriptionOverride.trim() || null,
          category: value.category,
          labels: value.labels
            .split(",")
            .map((label) => label.trim())
            .filter(Boolean),
          licenseFallback: value.licenseFallback.trim() || null,
        })
        form.reset()
        onOpenChange(false)
        onCreated()
      } catch (error) {
        setFailure(
          error instanceof ORPCError
            ? (refusals[error.code] ?? genericFailure)
            : genericFailure
        )
      }
  })
    function handleOpenChange(next: boolean) {
    if (!next && !form.state.isSubmitting) {
      setFailure(null)
      form.reset()
    }
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add a private template</DialogTitle>
          <DialogDescription>
            Add a GitHub-backed template or create a managed template for{" "}
            {organizationSlug} and publish its archive from the local project.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            void form.handleSubmit()
          }}
        >
          <OrganizationTemplateFields form={form} />
          {failure && (
            <p className="text-sm text-destructive" role="alert">
              {failure}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={form.state.isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={form.state.isSubmitting}>
              {form.state.isSubmitting ? "Adding..." : "Add template"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
