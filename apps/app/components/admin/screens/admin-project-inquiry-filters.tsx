"use client"

import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  INQUIRY_PROJECT_TYPES,
  INQUIRY_STATUSES,
} from "@/hooks/admin/use-project-inquiries"
import {
  projectTypeLabels,
  statusLabels,
} from "@/components/admin/project-inquiries/admin-project-inquiry-labels"
import type {
  InquiryProjectType,
  InquiryStatus,
} from "@/hooks/admin/use-project-inquiries"

export function AdminProjectInquiryFilters({
  status,
  projectType,
  onStatusChange,
  onProjectTypeChange,
}: {
  status: InquiryStatus | "all"
  projectType: InquiryProjectType | "all"
  onStatusChange: (value: InquiryStatus | "all") => void
  onProjectTypeChange: (value: InquiryProjectType | "all") => void
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="grid gap-2">
        <Label htmlFor="inquiry-status-filter">Status</Label>
        <Select
          value={status}
          onValueChange={(value) => onStatusChange(value as typeof status)}
        >
          <SelectTrigger id="inquiry-status-filter" className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {INQUIRY_STATUSES.map((item) => (
              <SelectItem key={item} value={item}>
                {statusLabels[item]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="inquiry-project-type-filter">Project type</Label>
        <Select
          value={projectType}
          onValueChange={(value) =>
            onProjectTypeChange(value as typeof projectType)
          }
        >
          <SelectTrigger
            id="inquiry-project-type-filter"
            className="w-full sm:w-56"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All project types</SelectItem>
            {INQUIRY_PROJECT_TYPES.map((item) => (
              <SelectItem key={item} value={item}>
                {projectTypeLabels[item]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
