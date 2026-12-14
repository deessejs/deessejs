"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

import { workspaceHomePath } from "@/lib/workspace-paths"

/**
 * The refusals the creation procedure declares, in the words of the
 * page.
 *
 * The client throws the declared code, so the dialog reads the code
 * and not the message: the message is for the person, the code is
 * for the program.
 */
const CREATE_FAILED_MESSAGE = "The organization could not be created."

const REFUSALS: Record<string, string> = {
  ORGANIZATION_NAME_INVALID: "That name cannot be used.",
  ORGANIZATION_EMAIL_VERIFICATION_REQUIRED:
    "Verify your email before creating an organization.",
  ORGANIZATION_CREATE_IN_PROGRESS:
    "An organization is already being created for this account.",
  ORGANIZATION_CREATE_FAILED: CREATE_FAILED_MESSAGE,
}

/** The organization a creation produced, as the callers see it. */
export type CreatedOrganization = {
  id: string
  slug: string
  name: string
}

/**
 * The outcome of a creation, as the caller reports it. A refusal carries
 * the declared code when the server gave one.
 */
export type CreateOrganizationResult =
  | { ok: true; organization: CreatedOrganization }
  | { ok: false; code: string | null }

/**
 * Creates an organization.
 *
 * The creation call comes from the caller through `onCreate`. The
 * dialog renders the refusal the caller reports and does not read the
 * transport error itself.
 *
 * The caller gives a name and nothing else. The slug is the
 * server's, and the organization the server created is the one the
 * caller lands in.
 *
 * The open state belongs to the caller, and the two props come as a
 * pair: a controlled dialog that cannot report its closure is a
 * dialog the caller cannot get out of. The dialog renders no trigger
 * of its own, so the two callers own theirs.
 *
 * `onCreated` is called after a successful creation and before the
 * navigation, so a caller whose list of organizations comes from the
 * browser can refresh it.
 */
export function CreateOrganizationDialog({
  open,
  onOpenChange,
  onCreate,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (name: string) => Promise<CreateOrganizationResult>
  onCreated?: (organization: CreatedOrganization) => void
}) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  function handleOpenChange(next: boolean) {
    if (next) {
      onOpenChange(true)
      return
    }
    // Closing clears the transient state. The name stays: a caller who
    // cancelled did not mean to throw it away.
    setError(null)
    setCreating(false)
    onOpenChange(false)
  }

  async function handleCreate() {
    if (name.trim().length === 0) return
    setCreating(true)
    setError(null)
    try {
      const result = await onCreate(name)
      if (!result.ok) {
        setCreating(false)
        const refusal = result.code ? REFUSALS[result.code] : undefined
        setError(refusal ?? CREATE_FAILED_MESSAGE)
        return
      }
      setName("")
      handleOpenChange(false)
      onCreated?.(result.organization)
      router.push(workspaceHomePath(result.organization.slug))
    } catch {
      setCreating(false)
      setError(CREATE_FAILED_MESSAGE)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create an organization</DialogTitle>
          <DialogDescription>
            The address of the organization is generated for you. The name is
            how it appears to the people who work in it.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Label htmlFor="organization-name">Name</Label>
          <Input
            id="organization-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Acme"
            autoComplete="off"
            maxLength={100}
          />
        </div>
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={creating || name.trim().length === 0}
            onClick={handleCreate}
          >
            {creating ? "Creating…" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
