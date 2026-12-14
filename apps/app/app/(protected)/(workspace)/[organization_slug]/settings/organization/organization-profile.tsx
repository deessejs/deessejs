"use client"

import { client } from "@/lib/client"
import { useState } from "react"
import { Input } from "@workspace/ui/components/input"
import { useRouter } from "next/navigation"
import { useForm } from "@tanstack/react-form"
import { z } from "zod"
import { toast } from "sonner"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import { Button } from "@workspace/ui/components/button"
import { OrganizationAvatar, CopyButton, hasControlCharacters } from "@/app/(protected)/(workspace)/[organization_slug]/settings/organization/organization-profile-header"

export const organizationProfileSchema = z.object({
  name: z
    .string()
    .min(1)
    .refine((value) => [...value].length <= 100, {
      message: "Use 100 characters or fewer.",
    })
    .refine((value) => !hasControlCharacters(value), {
      message: "Control characters are not allowed.",
    })
    .refine((value) => value === value.trim(), {
      message: "Remove spaces at the beginning or end.",
    }),
  logo: z
    .string()
    .max(2048)
    .refine(
      (value) => {
        if (!value) return true
        try {
          const url = new URL(value)
          return url.protocol === "https:" && !url.username && !url.password
        } catch {
          return false
        }
      },
      { message: "Enter a valid HTTPS image URL." }
    ),
})

type OrganizationProfile = {
  id: string
  slug: string
  name: string
  logo: string | null
  role: string
}

export function OrganizationProfile({
  organization,
}: {
  organization: OrganizationProfile
}) {
  const router = useRouter()
  const canManage = hasManagingRole(organization.role)
  const [logoPreview, setLogoPreview] = useState(organization.logo ?? "")
  const form = useForm({
    defaultValues: { name: organization.name, logo: organization.logo ?? "" },
    validators: { onSubmit: organizationProfileSchema },
    onSubmit: async ({ value }) => {
      const savedValues = { ...value, logo: value.logo.trim() }
      try {
        const { error } = await client.auth.organization.update({
          organizationId: organization.id,
          data: { name: savedValues.name, logo: savedValues.logo || null },
        })
        if (error) {
          toast.error(error.message ?? "Could not update organization")
          return
        }
        form.reset(savedValues)
        setLogoPreview(savedValues.logo)
        toast.success("Organization profile saved")
        router.refresh()
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not update organization")
      }
    },
  })

  const workspacePath = `/${organization.slug}`
  return (
    <div className="flex flex-col gap-6">
      <OrganizationAvatar
        slug={organization.slug}
        name={organization.name}
        logo={logoPreview}
        canManage={canManage}
      />

      {canManage ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void form.handleSubmit()
          }}
          noValidate
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="organization-name" className="text-sm font-medium">
              Display name
            </label>
            <form.Field name="name">
              {(field) => <>
                <Input id="organization-name" name={field.name} value={field.state.value} onBlur={field.handleBlur} onChange={(event) => field.handleChange(event.target.value)} required aria-describedby="organization-name-help" />
                {field.state.meta.errors.length > 0 && <p className="text-sm text-destructive" role="alert">{field.state.meta.errors.join(", ")}</p>}
              </>}
            </form.Field>
            <p
              id="organization-name-help"
              className="text-sm text-muted-foreground"
            >
              Renaming the organization does not change its workspace address.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="organization-logo" className="text-sm font-medium">
              Logo URL
            </label>
            <form.Field name="logo">
              {(field) => <>
                <Input id="organization-logo" name={field.name} type="text" inputMode="url" placeholder="https://example.com/logo.png" value={field.state.value} onBlur={field.handleBlur} onChange={(event) => { field.handleChange(event.target.value); setLogoPreview(event.target.value) }} />
                {field.state.meta.errors.length > 0 && <p className="text-sm text-destructive" role="alert">{field.state.meta.errors.join(", ")}</p>}
              </>}
            </form.Field>
            <p className="text-sm text-muted-foreground">
              Use an HTTPS image URL. Leave empty to use the organization
              initials.
            </p>
          </div>
          <form.Subscribe selector={(state) => [state.isDirty, state.isSubmitting] as const}>
            {([isDirty, isSubmitting]) => <div className="flex justify-end"><Button type="submit" disabled={!isDirty || isSubmitting} aria-busy={isSubmitting}>{isSubmitting ? "Saving..." : "Save changes"}</Button></div>}
          </form.Subscribe>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">
          Only organization owners and admins can edit this profile.
        </p>
      )}

      <dl className="grid gap-4 border-t pt-5 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <dt className="text-sm text-muted-foreground">Workspace address</dt>
            <dd className="truncate text-sm font-medium">{workspacePath}</dd>
          </div>
          <CopyButton
            value={() =>
              new URL(workspacePath, window.location.origin).toString()
            }
            label="Workspace URL"
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <dt className="text-sm text-muted-foreground">Organization ID</dt>
            <dd className="truncate font-mono text-xs">{organization.id}</dd>
          </div>
          <CopyButton value={() => organization.id} label="Organization ID" />
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Your role</dt>
          <dd className="text-sm font-medium">{organization.role}</dd>
        </div>
      </dl>
    </div>
  )
}
