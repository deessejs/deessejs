"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { useForm } from "@tanstack/react-form"
import {
  TemplateFormFields,
  templateFormSchema,
} from "@/components/admin/templates/template-form-fields"
import type {
  EditableTemplate,
  TemplateFormValues,
} from "@/components/admin/templates/template-form-fields"

import {
  getDefaultValues,
  changeTemplateField,
  closeTemplateDialog,
  getSubmitLabel,
  getFieldError,
} from "@/app/(protected)/admin/[[...adminPath]]/screens/create-template-dialog-helpers"

export type SaveAdminTemplate = (
  value: TemplateFormValues,
  template: EditableTemplate | null
) => Promise<void>

export function CreateTemplateDialog({
  open,
  onOpenChange,
  template,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  template: EditableTemplate | null
  onSave: SaveAdminTemplate
}) {
  const router = useRouter()
  const [failure, setFailure] = useState<string | null>(null)
  const form = useForm({
    defaultValues: getDefaultValues(template),
    validators: { onSubmit: templateFormSchema },
    onSubmit: async ({ value }) => {
      setFailure(null)
      try {
        await onSave(value, template)
        form.reset()
        onOpenChange(false)
        router.refresh()
      } catch (error) {
        setFailure(
          error instanceof Error
            ? error.message
            : "The template could not be saved. Try again."
        )
      }
    },
  })

  function handleOpenChange(next: boolean) {
    closeTemplateDialog(
      next,
      form.state.isSubmitting,
      form.reset,
      () => setFailure(null),
      onOpenChange
    )
  }

  const isEditing = Boolean(template)
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit template" : "Add a template"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the catalog details. The GitHub repository snapshot and slug will stay unchanged."
              : "Add a public GitHub template or create a managed entry for publishing from a validated archive."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          action={async () => form.handleSubmit()}
        >
          <form.Subscribe
            selector={(state) => ({
              values: state.values,
              fieldMeta: state.fieldMeta,
              isSubmitting: state.isSubmitting,
            })}
          >
            {({ values, fieldMeta, isSubmitting }) => {
              const submitLabel = getSubmitLabel(
                isSubmitting,
                isEditing,
                values.sourceType === "github"
              )

              return (
                <>
                  <TemplateFormFields
                    values={values}
                    errors={{
                      repositoryUrl: getFieldError(
                        fieldMeta.repositoryUrl?.errors[0]
                      ),
                      slug: getFieldError(fieldMeta.slug?.errors[0]),
                      name: getFieldError(fieldMeta.name?.errors[0]),
                    }}
                    template={template}
                    onChange={(name, value) =>
                      changeTemplateField(
                        name,
                        value,
                        values,
                        form.setFieldValue
                      )
                    }
                    allowManagedSource
                  />
                  {failure && (
                    <p className="text-sm text-destructive" role="alert">
                      {failure}
                    </p>
                  )}
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isSubmitting}
                      onClick={() => handleOpenChange(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                      {submitLabel}
                    </Button>
                  </DialogFooter>
                </>
              )
            }}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  )
}
