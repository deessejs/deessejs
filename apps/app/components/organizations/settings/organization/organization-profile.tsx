"use client"

import { useState } from "react"
import { Input } from "@workspace/ui/components/input"
import { useForm } from "@tanstack/react-form"
import { toast } from "sonner"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import { Button } from "@workspace/ui/components/button"
import { OrganizationAvatar } from "@/components/organizations/settings/organization/organization-profile-header.tsx"
import { OrganizationProfileDetails } from "@/components/organizations/settings/organization/organization-profile-details"
import { organizationProfileSchema } from "@/components/organizations/settings/organization/organization-profile-schema"

type OrganizationProfile = {
  id: string
  slug: string
  name: string
  logo: string | null
  role: string
}

export function OrganizationProfile({
  organization,
  uploadedAvatarUrl,
  onSave,
  onUploadAvatar,
  onRemoveAvatar,
}: {
  organization: OrganizationProfile
  uploadedAvatarUrl: string | null
  onSave: (values: { name: string; logo: string | null }) => Promise<void>
  onUploadAvatar: Parameters<typeof OrganizationAvatar>[0]["onUploadAvatar"]
  onRemoveAvatar: () => Promise<void>
}) {
  const canManage = hasManagingRole(organization.role)
  const [logoPreview, setLogoPreview] = useState(organization.logo ?? "")
  const form = useForm({
    defaultValues: { name: organization.name, logo: organization.logo ?? "" },
    validators: { onSubmit: organizationProfileSchema },
    onSubmit: async ({ value }) => {
      const savedValues = { ...value, logo: value.logo.trim() }
      try {
        await onSave({
          name: savedValues.name,
          logo: savedValues.logo || null,
        })
        form.reset(savedValues)
        setLogoPreview(savedValues.logo)
        toast.success("Organization profile saved")
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Could not update organization"
        )
      }
    },
  })

  return (
    <div className="flex flex-col gap-6">
      <OrganizationAvatar
        name={organization.name}
        logo={logoPreview}
        canManage={canManage}
        uploadedImageUrl={uploadedAvatarUrl}
        onUploadAvatar={onUploadAvatar}
        onRemoveAvatar={onRemoveAvatar}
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
              {(field) => (
                <>
                  <Input
                    id="organization-name"
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    required
                    aria-describedby="organization-name-help"
                  />
                  {field.state.meta.errors.length > 0 && (
                    <p className="text-sm text-destructive" role="alert">
                      {field.state.meta.errors.join(", ")}
                    </p>
                  )}
                </>
              )}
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
              {(field) => (
                <>
                  <Input
                    id="organization-logo"
                    name={field.name}
                    type="text"
                    inputMode="url"
                    placeholder="https://example.com/logo.png"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => {
                      field.handleChange(event.target.value)
                      setLogoPreview(event.target.value)
                    }}
                  />
                  {field.state.meta.errors.length > 0 && (
                    <p className="text-sm text-destructive" role="alert">
                      {field.state.meta.errors.join(", ")}
                    </p>
                  )}
                </>
              )}
            </form.Field>
            <p className="text-sm text-muted-foreground">
              Use an HTTPS image URL. Leave empty to use the organization
              initials.
            </p>
          </div>
          <form.Subscribe
            selector={(state) => [state.isDirty, state.isSubmitting] as const}
          >
            {([isDirty, isSubmitting]) => (
              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={!isDirty || isSubmitting}
                  aria-busy={isSubmitting}
                >
                  {isSubmitting ? "Saving..." : "Save changes"}
                </Button>
              </div>
            )}
          </form.Subscribe>
        </form>
      ) : (
        <p className="text-sm text-muted-foreground">
          Only organization owners and admins can edit this profile.
        </p>
      )}

      <OrganizationProfileDetails
        id={organization.id}
        slug={organization.slug}
        role={organization.role}
      />
    </div>
  )
}
