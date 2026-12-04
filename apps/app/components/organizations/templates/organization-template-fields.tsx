import { CATEGORY_LABELS, CATEGORY_SLUGS } from "@workspace/api/templates-labels"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { switchTemplateSource } from "@/lib/template-source-form"
import { Field } from "./organization-template-form-field"
import type { ReactFormExtendedApi } from "@tanstack/react-form"
import type {
  FormValues,
  formSchema,
} from "./create-organization-template-form"

type OrganizationTemplateForm = ReactFormExtendedApi<
  FormValues,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  typeof formSchema,
  undefined,
  undefined,
  undefined,
  undefined,
  never
>

export function OrganizationTemplateFields({ form }: { form: OrganizationTemplateForm }) {
  const repositoryError = form.state.fieldMeta.repositoryUrl?.errors[0]
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Source" controlId="organization-template-source">
              <Select
                value={form.getFieldValue("sourceType")}
                onValueChange={(value) => {
                  if (value === "github" || value === "managed") {
                    const next = switchTemplateSource(
                      {
                        sourceType: form.getFieldValue("sourceType"),
                        repositoryUrl: form.getFieldValue("repositoryUrl"),
                      },
                      value
                    )
                    form.setFieldValue("sourceType", next.sourceType)
                    form.setFieldValue("repositoryUrl", next.repositoryUrl)
                  }
                }}
              >
                <SelectTrigger
                  id="organization-template-source"
                  className="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="github">
                    Public GitHub repository
                  </SelectItem>
                  <SelectItem value="managed">Managed archive</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            {form.getFieldValue("sourceType") === "github" && (
              <Field
                label="GitHub repository URL"
                controlId="organization-template-repository-url"
                error={
                  typeof repositoryError === "string"
                    ? repositoryError
                    : undefined
                }
              >
                <form.Field name="repositoryUrl">
                  {(field) => (
                    <Input
                      id="organization-template-repository-url"
                      value={field.state.value}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      placeholder="https://github.com/owner/repository"
                      autoComplete="url"
                    />
                  )}
                </form.Field>
              </Field>
            )}
            <Field
              label="Template slug"
              controlId="organization-template-slug"
              error={form.state.fieldMeta.slug?.errors[0] as string | undefined}
            >
              <form.Field name="slug">
                {(field) => (
                  <Input
                    id="organization-template-slug"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="my-template"
                    autoComplete="off"
                  />
                )}
              </form.Field>
            </Field>
            <Field
              label="Display name"
              controlId="organization-template-name"
              error={form.state.fieldMeta.name?.errors[0] as string | undefined}
            >
              <form.Field name="name">
                {(field) => (
                  <Input
                    id="organization-template-name"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="My Template"
                  />
                )}
              </form.Field>
            </Field>
            <Field label="Category" controlId="organization-template-category">
              <Select
                value={form.getFieldValue("category")}
                onValueChange={(value) => {
                  const nextCategory = CATEGORY_SLUGS.find(
                    (option) => option === value
                  )
                  if (nextCategory) {
                    form.setFieldValue("category", nextCategory)
                  }
                }}
              >
                <SelectTrigger
                  id="organization-template-category"
                  className="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_SLUGS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {CATEGORY_LABELS[option]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field
              label="Labels"
              controlId="organization-template-labels"
              hint="Comma-separated, for example nextjs, drizzle"
            >
              <form.Field name="labels">
                {(field) => (
                  <Input
                    id="organization-template-labels"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="nextjs, drizzle"
                  />
                )}
              </form.Field>
            </Field>
            <Field
              label="License fallback"
              controlId="organization-template-license"
              hint="Optional editorial value"
            >
              <form.Field name="licenseFallback">
                {(field) => (
                  <Input
                    id="organization-template-license"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="MIT"
                  />
                )}
              </form.Field>
            </Field>
      </div>
      <Field
            label="Description override"
            controlId="organization-template-description"
            hint="Leave blank to use the GitHub repository description."
          >
            <form.Field name="descriptionOverride">
              {(field) => (
                <Textarea
                  id="organization-template-description"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  rows={3}
                />
              )}
            </form.Field>
      </Field>
    </>
  )
}
