import { describe, expect, it } from "vitest"

import {
  organizationContextKey,
  projectContextKey,
} from "@/lib/dashboard-context-keys"

describe("dashboard context scope keys", () => {
  it("resets organization state when identity or server projection changes", () => {
    const organization = {
      id: "org-a",
      slug: "alpha",
      name: "Alpha",
      role: "member",
    }

    expect(organizationContextKey(organization)).toBe(
      organizationContextKey({ ...organization }),
    )
    expect(organizationContextKey(organization)).not.toBe(
      organizationContextKey({ ...organization, id: "org-b" }),
    )
    expect(organizationContextKey(organization)).not.toBe(
      organizationContextKey({ ...organization, role: "admin" }),
    )
    expect(organizationContextKey(organization)).not.toBe(
      organizationContextKey({ ...organization, name: "Renamed" }),
    )
  })

  it("resets project state across organizations, project IDs, and renames", () => {
    const project = {
      organizationId: "org-a",
      projectId: "project-1",
      name: "Project One",
    }

    expect(projectContextKey(project)).toBe(projectContextKey({ ...project }))
    expect(projectContextKey(project)).not.toBe(
      projectContextKey({ ...project, organizationId: "org-b" }),
    )
    expect(projectContextKey(project)).not.toBe(
      projectContextKey({ ...project, projectId: "project-2" }),
    )
    expect(projectContextKey(project)).not.toBe(
      projectContextKey({ ...project, name: "Renamed" }),
    )
  })
})
