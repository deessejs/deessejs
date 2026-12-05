import { DialogDescription, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"

export function OfficialBlockDialogHeader() {
  return (
    <DialogHeader>
          <DialogTitle>Add an official block</DialogTitle>
          <DialogDescription>
            Import a public GitHub repository. The current revision is pinned
            and published in the official catalog after its descriptor passes
            validation.
          </DialogDescription>
    </DialogHeader>
  )
}
