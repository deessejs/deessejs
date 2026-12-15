"use client"

import { useForm } from "@tanstack/react-form"
import { useQueryClient } from "@tanstack/react-query"
import { z } from "zod"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"

import { client } from "@/lib/client"
import { useOrganization } from "@/hooks/workspace/use-organization"
import { useProject } from "@/hooks/workspace/use-project"
import { hasManagingRole } from "@workspace/core/auth/organization/roles"
import {
  organizationProjectQueryKey,
  organizationProjectsQueryKey,
} from "@/lib/github-projects-query"
import type { ProjectHostingView } from "@/components/organizations/projects/project-hosting-card"
import { ProjectHostingSettings } from "@/components/organizations/projects/project-hosting-settings"

const projectDisplayNameFormSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Enter a project name.")
    .max(80, "Use 80 characters or fewer."),
})

export function ProjectGeneralSettings({
  repositoryFullName,
  configurationPath,
  hosting,
}: {
  repositoryFullName: string
  configurationPath: string
  hosting: ProjectHostingView
}) {
  const queryClient = useQueryClient()
  const { slug: organizationSlug, role } = useOrganization()
  const { projectId, name, update, refresh } = useProject()
  const canManage = hasManagingRole(role)
  const form = useForm({
    defaultValues: { displayName: name },
    validators: { onSubmit: projectDisplayNameFormSchema },
    onSubmit: async ({ value }) => {
      const displayName = value.displayName.trim()
      try {
        const result = await client.rpc.githubApp.projects.updateDisplayName({
          slug: organizationSlug,
          projectId,
          displayName:
            displayName === repositoryProjectName(repositoryFullName)
              ? null
              : displayName,
        })
        update(result.displayName ?? repositoryProjectName(repositoryFullName))
        form.reset({ displayName })
        await queryClient.invalidateQueries({
          queryKey: organizationProjectQueryKey(organizationSlug, projectId),
        })
        await queryClient.invalidateQueries({
          queryKey: organizationProjectsQueryKey(organizationSlug),
        })
        toast.success("Project settings saved")
        refresh()
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Could not save project settings"
        )
      }
    },
  })

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-2 border-b pb-6">
        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Project settings
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage this project&apos;s display name. Its GitHub repository and
          project address stay the same.
        </p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>
            Choose a display name for this project. The GitHub repository and
            project address stay the same.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {canManage ? (
            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault()
                void form.handleSubmit()
              }}
              noValidate
            >
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="project-display-name"
                  className="text-sm font-medium"
                >
                  Display name
                </label>
                <form.Field name="displayName">
                  {(field) => (
                    <>
                      <Input
                        id="project-display-name"
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                        maxLength={80}
                        required
                        aria-describedby="project-display-name-help"
                      />
                      {field.state.meta.errors.length > 0 ? (
                        <p className="text-sm text-destructive" role="alert">
                          {field.state.meta.errors.join(", ")}
                        </p>
                      ) : null}
                    </>
                  )}
                </form.Field>
                <p
                  id="project-display-name-help"
                  className="text-sm text-muted-foreground"
                >
                  Use “{repositoryProjectName(repositoryFullName)}” to clear the
                  custom name and show the GitHub repository name.
                </p>
              </div>
              <form.Subscribe
                selector={(state) =>
                  [state.isDirty, state.isSubmitting] as const
                }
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
              Only organization owners and admins can edit this project.
            </p>
          )}
          <dl className="mt-6 grid gap-4 border-t pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">GitHub repository</dt>
              <dd className="font-medium">{repositoryFullName}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Project ID</dt>
              <dd className="font-mono text-xs break-all">{projectId}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Configuration file</dt>
              <dd className="font-medium">{configurationPath}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
      <ProjectHostingSettings {...hosting} />
    </div>
  )
}

function repositoryProjectName(repositoryFullName: string): string {
  return repositoryFullName.split("/").at(-1) ?? repositoryFullName
}
