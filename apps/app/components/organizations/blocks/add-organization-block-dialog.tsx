"use client"

import { useState } from "react"
import { Dialog, DialogContent } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Field } from "@/components/organizations/blocks/add-organization-block-field"
import { AddOrganizationBlockHeader } from "@/components/organizations/blocks/add-organization-block-header"
import { AddOrganizationBlockActions } from "@/components/organizations/blocks/add-organization-block-actions"
import { AddOrganizationBlockFailure } from "@/components/organizations/blocks/add-organization-block-failure"
import { Textarea } from "@workspace/ui/components/textarea"
import { useForm } from "@tanstack/react-form"

import {
  defaults,
  failures,
  schema,
  type FormValues,
} from "@/components/organizations/blocks/add-organization-block-form"
import type { OrganizationBlockCallResult } from "@/components/organizations/blocks/organization-block-types"
export function AddOrganizationBlockDialog({
  open,
  onOpenChange,
  onImport,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImport: (value: FormValues) => Promise<OrganizationBlockCallResult>
  onCreated: () => void
}) {
  const [failure, setFailure] = useState<string | null>(null)
  const form = useForm({
    defaultValues: defaults,
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      setFailure(null)
      try {
        const result = await onImport(value)
        if (!result.ok) {
          setFailure(
            (result.code !== null ? failures[result.code] : undefined) ??
              "The block could not be imported. Check its descriptor and try again."
          )
          return
        }
        form.reset()
        onOpenChange(false)
        onCreated()
      } catch {
        setFailure(
          "The block could not be imported. Check its descriptor and try again."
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

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <AddOrganizationBlockHeader />
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="GitHub repository URL"
              id="block-repository-url"
              error={
                form.getFieldValue("repositoryUrl") &&
                (form.state.fieldMeta.repositoryUrl?.errors[0] as
                  | string
                  | undefined)
              }
            >
              <form.Field name="repositoryUrl">
                {(field) => (
                  <Input
                    id="block-repository-url"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="https://github.com/owner/repository"
                    autoComplete="url"
                  />
                )}
              </form.Field>
            </Field>
            <Field
              label="Block slug"
              id="block-slug"
              error={form.state.fieldMeta.slug?.errors[0] as string | undefined}
            >
              <form.Field name="slug">
                {(field) => (
                  <Input
                    id="block-slug"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="my-block"
                    autoComplete="off"
                  />
                )}
              </form.Field>
            </Field>
            <Field
              label="Display name"
              id="block-name"
              error={form.state.fieldMeta.name?.errors[0] as string | undefined}
            >
              <form.Field name="name">
                {(field) => (
                  <Input
                    id="block-name"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="My Block"
                  />
                )}
              </form.Field>
            </Field>
            <Field
              label="Category"
              id="block-category"
              error={
                form.state.fieldMeta.category?.errors[0] as string | undefined
              }
            >
              <form.Field name="category">
                {(field) => (
                  <Input
                    id="block-category"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="integration"
                  />
                )}
              </form.Field>
            </Field>
            <Field
              label="Descriptor subdirectory"
              id="block-subdirectory"
              hint="Leave empty when deesse-block.json is at the repository root."
              error={
                form.state.fieldMeta.subdirectory?.errors[0] as
                  | string
                  | undefined
              }
            >
              <form.Field name="subdirectory">
                {(field) => (
                  <Input
                    id="block-subdirectory"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="blocks/my-block"
                  />
                )}
              </form.Field>
            </Field>
          </div>
          <Field
            label="Description"
            id="block-description"
            hint="Optional organization presentation text."
            error={
              form.state.fieldMeta.description?.errors[0] as string | undefined
            }
          >
            <form.Field name="description">
              {(field) => (
                <Textarea
                  id="block-description"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  rows={3}
                />
              )}
            </form.Field>
          </Field>
          <AddOrganizationBlockFailure message={failure} />
          <AddOrganizationBlockActions
            isSubmitting={form.state.isSubmitting}
            onCancel={() => handleOpenChange(false)}
          />
        </form>
      </DialogContent>
    </Dialog>
  )
}
