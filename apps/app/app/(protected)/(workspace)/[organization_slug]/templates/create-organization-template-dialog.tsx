"use client"

import { client } from "@/lib/client"
import { useRef, useState } from "react"
import { useForm } from "@tanstack/react-form"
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

import { genericFailure, refusals } from "@/components/organizations/templates/create-organization-template-form"
import { OrganizationTemplateFields } from "@/components/organizations/templates/organization-template-fields"
import { defaults, formSchema } from "@/components/organizations/templates/create-organization-template-form"
import { repositoryUrlForSource } from "@/lib/template-source-form"
import { handleTanStackFormSubmit } from "@/lib/handle-tanstack-form-submit"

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
  const submissionSucceeded = useRef(false)
  const form = useForm({
    defaultValues: defaults,
    validators: { onSubmit: formSchema },
    onSubmit: async ({ value }) => {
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
        submissionSucceeded.current = true
        onOpenChange(false)
        onCreated()
      } catch (error) {
        setFailure(
          error instanceof ORPCError
            ? (refusals[error.code] ?? genericFailure)
            : genericFailure
        )
      }
    },
  })
  function handleOpenChange(next: boolean) {
    if (!next && !form.state.isSubmitting) {
      setFailure(null)
      form.reset()
    }
    onOpenChange(next)
  }
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    handleTanStackFormSubmit(event, () => {
      submissionSucceeded.current = false
      void form.handleSubmit().then(() => {
        if (submissionSucceeded.current) form.reset()
      })
    })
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
          onSubmit={handleSubmit}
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
