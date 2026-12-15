"use client"

import { useState, type ComponentProps } from "react"
import { ORPCError } from "@orpc/client"
import { client } from "@/lib/client"
import type { FormValues } from "@/components/admin/blocks/official-block-form"
import { AdminOfficialBlockCreateButton } from "@/components/admin/screens/admin-official-block-create-button.tsx"
import {
  AdminBlockSubmissionReview,
  type BlockSubmissionDecision,
} from "@/components/admin/screens/admin-block-submission-review.tsx"
import { usePlaybookSignups } from "@/hooks/admin/use-playbook-signups"
import { useProjectInquiriesWorkspace } from "@/hooks/admin/use-project-inquiries-workspace"
import { AdminProjectInquiriesWorkspace } from "@/components/admin/screens/admin-project-inquiries-workspace.tsx"
import { PlaybookSignupsScreen } from "@/components/admin/screens/playbook-signups.tsx"
import {
  useDesignSystemEditor,
  type DesignSystemEditorData,
} from "@/hooks/design-system/use-design-system-editor"
import {
  useManagedDatabasesFlag,
  useUpdateManagedDatabasesFlag,
} from "@/hooks/admin/use-feature-flag"
import { ManagedDatabasesFlagControl } from "@/components/admin/screens/managed-databases-flag-control.tsx"
import { DesignSystemEditor } from "@/components/admin/screens/design-system-editor.tsx"

export function PlaybookSignupsClient() {
  const [offset, setOffset] = useState(0)
  const signups = usePlaybookSignups(offset)
  return (
    <PlaybookSignupsScreen
      signups={signups}
      offset={offset}
      onOffsetChange={setOffset}
    />
  )
}

export function ProjectInquiriesClient() {
  const view = useProjectInquiriesWorkspace()
  return <AdminProjectInquiriesWorkspace view={view} />
}

export function ManagedDatabasesFlagClient() {
  const flag = useManagedDatabasesFlag()
  const update = useUpdateManagedDatabasesFlag()
  return <ManagedDatabasesFlagControl flag={flag} update={update} />
}

export function DesignSystemEditorClient({
  initial,
  kind,
}: {
  initial?: DesignSystemEditorData
  kind?: "component" | "section"
}) {
  const editor = useDesignSystemEditor(initial, kind)
  return <DesignSystemEditor editor={editor} initial={initial} />
}

export function AdminOfficialBlockCreateClient({ label }: { label: string }) {
  return (
    <AdminOfficialBlockCreateButton
      label={label}
      onCreate={createOfficialBlock}
    />
  )
}

export function AdminBlockSubmissionReviewClient({
  submissions,
}: {
  submissions: ComponentProps<typeof AdminBlockSubmissionReview>["submissions"]
}) {
  return (
    <AdminBlockSubmissionReview
      submissions={submissions}
      onDecide={decideBlockSubmission}
    />
  )
}

async function decideBlockSubmission({
  publicationId,
  approve,
  reason,
}: BlockSubmissionDecision) {
  if (approve) {
    await client.rpc.admin.templates.blockPublications.approve({
      publicationId,
      reason: reason || null,
    })
    return
  }
  await client.rpc.admin.templates.blockPublications.reject({
    publicationId,
    reason,
  })
}

async function createOfficialBlock(input: FormValues) {
  try {
    await client.rpc.admin.blocks.createOfficial(input)
  } catch (error) {
    throw new Error(
      error instanceof ORPCError && error.code === "CONFLICT"
        ? "An official block with this slug already exists."
        : "The official block could not be published. Check its GitHub source and descriptor, then try again."
    )
  }
}
