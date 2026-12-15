"use client"

import { useMemo, useState } from "react"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { SearchIcon } from "lucide-react"
import { AdminTemplateCreateButton } from "@/components/admin/screens/admin-template-editor.tsx"
import {
  AdminTemplatesTable,
  type AdminTemplateDeleteInput,
} from "@/components/admin/screens/admin-templates-table.tsx"
import type { SaveAdminTemplate } from "@/components/admin/screens/create-template-dialog.tsx"
import type { AdminTemplate } from "@/components/admin/templates/admin-template-types"

export function AdminTemplatesCatalog({
  templates,
  onSave,
  onDelete,
}: {
  templates: AdminTemplate[]
  onSave: SaveAdminTemplate
  onDelete: (input: AdminTemplateDeleteInput) => Promise<void>
}) {
  const [query, setQuery] = useState("")
  const needle = query.trim().toLocaleLowerCase()
  const filtered = useMemo(
    () =>
      needle
        ? templates.filter((template) =>
            [template.name, template.slug, template.owner, template.repo]
              .join(" ")
              .toLocaleLowerCase()
              .includes(needle)
          )
        : templates,
    [needle, templates]
  )

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <InputGroup className="w-full sm:max-w-sm">
          <InputGroupAddon>
            <SearchIcon aria-hidden />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Search templates"
            placeholder="Search templates"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>
        <p className="text-sm text-muted-foreground">
          {templates.length} {templates.length === 1 ? "template" : "templates"}
        </p>
      </div>

      {templates.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
          <h3 className="text-lg font-semibold">No templates yet</h3>
          <p className="max-w-md text-sm text-muted-foreground">
            Add a public GitHub repository to start building the official
            template catalog.
          </p>
          <AdminTemplateCreateButton
            label="Add your first template"
            onSave={onSave}
          />
        </section>
      ) : filtered.length === 0 ? (
        <p className="rounded-lg border px-6 py-12 text-center text-sm text-muted-foreground">
          No templates match your search.
        </p>
      ) : (
        <AdminTemplatesTable
          templates={filtered}
          onSave={onSave}
          onDelete={onDelete}
        />
      )}
    </div>
  )
}
