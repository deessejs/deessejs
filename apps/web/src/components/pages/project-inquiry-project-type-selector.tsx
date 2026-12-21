import { PROJECT_INQUIRY_PROJECT_TYPES } from "@workspace/contracts/v1"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { ChevronDown } from "lucide-react"
import {
  PROJECT_TYPE_LABELS,
  toggleProjectType,
  type ProjectInquiryFormOutput,
} from "@/components/pages/project-inquiry-form-schema"

type ProjectTypes = ProjectInquiryFormOutput["projectTypes"]

export function ProjectTypeSelector({
  idPrefix,
  value,
  invalid,
  onChange,
}: {
  idPrefix: string
  value: ProjectTypes
  invalid: boolean
  onChange: (value: ProjectTypes) => void
}) {
  const selectedSummary = value.map((type) => PROJECT_TYPE_LABELS[type]).join(", ")

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          id={`${idPrefix}-types-trigger`}
          type="button"
          variant="outline"
          className="w-full justify-between font-normal"
          aria-label={`What are you building? ${selectedSummary || "No project types selected"}`}
          aria-invalid={invalid}
          aria-describedby={`${idPrefix}-types-error`}
        >
          <span className="truncate text-left">
            {selectedSummary || "Select project types"}
          </span>
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        aria-label="Project types"
        className="max-h-64"
      >
        {PROJECT_INQUIRY_PROJECT_TYPES.map((type) => (
          <DropdownMenuCheckboxItem
            key={type}
            checked={value.includes(type)}
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={(checked) =>
              onChange(toggleProjectType(value, type, checked))
            }
          >
            {PROJECT_TYPE_LABELS[type]}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
