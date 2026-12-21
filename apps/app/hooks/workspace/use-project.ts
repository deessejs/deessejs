"use client"

import { useContext } from "react"

import { ProjectContext } from "@/components/providers/project-provider"

export function useOptionalProject() {
  return useContext(ProjectContext)
}

export function useProject() {
  const project = useOptionalProject()
  if (!project) {
    throw new Error("useProject must be used within a ProjectProvider")
  }
  return project
}
