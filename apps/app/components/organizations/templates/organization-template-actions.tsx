import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { ArchiveXIcon, CircleCheckIcon, EllipsisIcon, HistoryIcon, Trash2Icon, Undo2Icon } from "lucide-react"
import type { OrganizationTemplate } from "@/components/organizations/templates/template-table-model"
import { isManagedDraftDeletionCandidate } from "@/components/templates/template-deletion-policy"

export function TemplateActions({
  template,
  canManage,
  onRequestPublication,
  onWithdrawPublication,
  onDeleteTemplate,
  onUnpublishPublication,
}: {
  template: OrganizationTemplate
  canManage: boolean
  onRequestPublication: (template: OrganizationTemplate) => void
  onWithdrawPublication: (templateId: string) => void
  onDeleteTemplate: (template: OrganizationTemplate) => void
  onUnpublishPublication: (template: OrganizationTemplate) => void
}) {
  if (!canManage) {
    return <span className="sr-only">No management actions available</span>
  }

  const isPending = template.publication?.reviewStatus === "pending"
  const actionLabel = isPending
    ? "Withdraw publication request"
    : template.currentlyPublished
      ? "Submit template updates"
      : "Request template publication"
  const canDeleteDraft = isManagedDraftDeletionCandidate(template)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Actions for ${template.name}`}
          className="size-9"
        >
          <EllipsisIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-max max-w-[calc(100vw-1rem)] min-w-[min(16rem,calc(100vw-1rem))] overflow-x-auto"
      >
        <DropdownMenuLabel className="max-w-56 truncate">
          {template.name}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() =>
            isPending
              ? onWithdrawPublication(template.id)
              : onRequestPublication(template)
          }
          className={`whitespace-nowrap ${isPending ? "text-destructive focus:text-destructive" : ""}`}
        >
          {isPending ? (
            <Undo2Icon aria-hidden />
          ) : template.currentlyPublished ? (
            <HistoryIcon aria-hidden />
          ) : (
            <CircleCheckIcon aria-hidden />
          )}
          {actionLabel}
        </DropdownMenuItem>
        {canDeleteDraft ? (
          <DropdownMenuItem
            onSelect={() => onDeleteTemplate(template)}
            className="whitespace-nowrap text-destructive focus:text-destructive"
          >
            <Trash2Icon aria-hidden />
            Permanently delete draft
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            onSelect={() => onDeleteTemplate(template)}
            className="whitespace-nowrap text-destructive focus:text-destructive"
          >
            <Trash2Icon aria-hidden />
            Delete template
          </DropdownMenuItem>
        )}
        {template.currentPublicationId ? (
          <DropdownMenuItem
            onSelect={() => onUnpublishPublication(template)}
            className="whitespace-nowrap text-destructive focus:text-destructive"
          >
            <ArchiveXIcon aria-hidden />
            Unpublish from community catalog
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
