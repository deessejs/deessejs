"use client"

import { useState } from "react"

import { Button } from "@workspace/ui/components/button"
import type { ProjectInquiryFormOutput } from "@/components/pages/project-inquiry-form-schema"
import { ProjectTypeSelector } from "@/components/pages/project-inquiry-project-type-selector"

type ProjectTypes = ProjectInquiryFormOutput["projectTypes"]

export function MultiSelectSpecimen() {
  const [selectedTypes, setSelectedTypes] = useState<ProjectTypes>([])
  const errorId = "reference-project-types-error"
  const invalid = selectedTypes.length === 0

  return (
    <div
      className="max-w-xl space-y-4"
      data-testid="application-type-multiselect"
    >
      <div className="space-y-2">
        <p className="text-label-14 font-medium">What are you building?</p>
        <ProjectTypeSelector
          idPrefix="reference-project"
          value={selectedTypes}
          invalid={invalid}
          onChange={setSelectedTypes}
        />
        <p
          id={errorId}
          aria-live="polite"
          className={
            invalid
              ? "text-copy-13 text-destructive"
              : "text-copy-13 text-muted-foreground"
          }
        >
          {invalid
            ? "Choose at least one project type."
            : `${selectedTypes.length} project type${selectedTypes.length === 1 ? "" : "s"} selected.`}
        </p>
      </div>
      {selectedTypes.length > 0 ? (
        <ul
          aria-label="Selected project types"
          className="flex flex-wrap gap-2"
        >
          {selectedTypes.map((type) => (
            <li
              key={type}
              className="rounded-sm border border-border px-2 py-1 text-label-12 text-foreground"
            >
              {type.replaceAll("_", " ")}
            </li>
          ))}
        </ul>
      ) : null}
      <Button
        variant="outline"
        size="sm"
        type="button"
        onClick={() => setSelectedTypes([])}
        disabled={invalid}
      >
        Clear selections
      </Button>
    </div>
  )
}
