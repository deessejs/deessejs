import { DialogDescription, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"

export function AddOrganizationBlockHeader() {
  return (
    <DialogHeader>
          <DialogTitle>Add a private block</DialogTitle>
          <DialogDescription>
            Import a public GitHub repository. Its deesse-block.json descriptor
            is validated and pinned to the resolved commit.
          </DialogDescription>
    </DialogHeader>
  )
}
