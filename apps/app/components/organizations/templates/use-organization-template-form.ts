import { useForm } from "@tanstack/react-form"
import { defaults, formSchema, type FormValues } from "./create-organization-template-form.js"

export function useOrganizationTemplateForm(onSubmit: (value: FormValues) => Promise<void>) {
  return useForm({
    defaultValues: defaults,
    validators: { onSubmit: formSchema },
    onSubmit: async ({ value }) => onSubmit(value),
  })
}

export type OrganizationTemplateForm = ReturnType<typeof useOrganizationTemplateForm>
