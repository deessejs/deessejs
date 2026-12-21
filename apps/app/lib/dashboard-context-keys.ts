export function organizationContextKey(organization: {
  id: string
  slug: string
  name: string
  role: string
}) {
  return JSON.stringify([
    organization.id,
    organization.slug,
    organization.name,
    organization.role,
  ])
}

export function projectContextKey(project: {
  organizationId: string
  projectId: string
  name: string
}) {
  return JSON.stringify([
    project.organizationId,
    project.projectId,
    project.name,
  ])
}
