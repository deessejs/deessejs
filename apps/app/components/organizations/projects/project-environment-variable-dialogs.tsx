import { useState } from "react"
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
import type { VercelProjectEnvironmentVariableV1 } from "@workspace/contracts/v1"

export function ProjectEnvironmentVariableDialogs({
  scope,
  editing,
  deleting,
  pending,
  onEditOpenChange,
  onDeleteOpenChange,
  onReplace,
  onDelete,
}: {
  scope: "preview" | "production"
  editing: VercelProjectEnvironmentVariableV1 | null
  deleting: VercelProjectEnvironmentVariableV1 | null
  pending: boolean
  onEditOpenChange: (open: boolean) => void
  onDeleteOpenChange: (open: boolean) => void
  onReplace: (input: { id: string; value: string }) => Promise<void>
  onDelete: (id: string) => Promise<void>
}) {
  const [replacement, setReplacement] = useState("")
  const [saving, setSaving] = useState(false)

  async function replace() {
    if (!editing) return
    setSaving(true)
    try {
      await onReplace({ id: editing.id, value: replacement })
      setReplacement("")
      onEditOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!deleting) return
    setSaving(true)
    try {
      await onDelete(deleting.id)
      onDeleteOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setReplacement("")
            onEditOpenChange(false)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace {editing?.key}</DialogTitle>
            <DialogDescription>
              Enter a new value for {scope}. The saved value cannot be viewed or
              prefilled.
            </DialogDescription>
          </DialogHeader>
          <label className="grid gap-1 text-sm">
            New value
            <Input
              type="password"
              value={replacement}
              onChange={(event) => setReplacement(event.currentTarget.value)}
              autoComplete="new-password"
              required
              maxLength={65_536}
            />
          </label>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onEditOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!replacement || pending || saving}
              onClick={() => void replace()}
            >
              {pending || saving ? "Saving…" : "Replace value"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) onDeleteOpenChange(false)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleting?.key}?</DialogTitle>
            <DialogDescription>
              This removes the variable from {scope} in Vercel. Other
              environments are unchanged.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onDeleteOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={pending || saving}
              onClick={() => void remove()}
            >
              {pending || saving ? "Deleting…" : "Delete variable"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
