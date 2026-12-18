import { useState } from "react"
import { useForm } from "@tanstack/react-form"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

type NewVariable = { key: string; value: string; type: "secret" | "config" }

const defaultValues: NewVariable = { key: "", value: "", type: "secret" }

function isPublicPrefix(key: string) {
  return key.toUpperCase().startsWith("NEXT_PUBLIC_")
}

export function ProjectEnvironmentVariableCreateForm({
  scope,
  pending,
  onCreate,
}: {
  scope: "preview" | "production"
  pending: boolean
  onCreate: (input: NewVariable) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const form = useForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      await onCreate(value)
      form.reset()
      setOpen(false)
    },
  })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button type="button" onClick={() => setOpen(true)} disabled={pending}>
        Add variable
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add {scope} variable</DialogTitle>
          <DialogDescription>
            Values are sent to Vercel and cannot be viewed here after saving.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void form.handleSubmit()
          }}
          className="grid gap-4"
        >
          <label className="grid gap-1 text-sm">
            Key
            <form.Field name="key">
              {(field) => (
                <Input
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) =>
                    field.handleChange(event.currentTarget.value)
                  }
                  autoComplete="off"
                  required
                  maxLength={256}
                  pattern="[A-Za-z_][A-Za-z0-9_]*"
                />
              )}
            </form.Field>
          </label>
          <label className="grid gap-1 text-sm">
            Value
            <form.Field name="value">
              {(field) => (
                <Input
                  name={field.name}
                  type="password"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) =>
                    field.handleChange(event.currentTarget.value)
                  }
                  autoComplete="new-password"
                  required
                  maxLength={65_536}
                />
              )}
            </form.Field>
          </label>
          <label className="grid gap-1 text-sm">
            Type
            <form.Field name="type">
              {(field) => (
                <form.Subscribe selector={(state) => state.values.key}>
                  {(keyValue) => (
                    <Select
                      value={field.state.value}
                      onValueChange={(next) =>
                        field.handleChange(
                          next === "config" ? "config" : "secret"
                        )
                      }
                    >
                      <SelectTrigger aria-label="Variable type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem
                          value="secret"
                          disabled={isPublicPrefix(keyValue)}
                        >
                          Secret (write only)
                        </SelectItem>
                        <SelectItem value="config">
                          Config (readable in Vercel)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </form.Subscribe>
              )}
            </form.Field>
          </label>
          <form.Subscribe selector={(state) => state.values.key}>
            {(keyValue) =>
              isPublicPrefix(keyValue) ? (
                <p className="text-xs text-muted-foreground">
                  Vercel exposes NEXT_PUBLIC_ variables to browsers. Use Config
                  for public values.
                </p>
              ) : null
            }
          </form.Subscribe>
          <div className="flex justify-end">
            <form.Subscribe
              selector={(state) =>
                [state.values.key, state.values.type] as const
              }
            >
              {([keyValue, selectedType]) => (
                <Button
                  type="submit"
                  disabled={
                    pending ||
                    (isPublicPrefix(keyValue) && selectedType === "secret")
                  }
                  aria-busy={pending}
                >
                  {pending ? "Saving…" : "Add variable"}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
