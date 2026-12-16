"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import type { VercelEnvironmentScope, VercelEnvironmentVariable } from "@workspace/core/client"

type Variable = VercelEnvironmentVariable

export function ProjectEnvironmentVariables({
  scope,
  variables,
  canManage,
  pending,
  loading,
  error,
  onScopeChange,
  onCreate,
  onReplace,
  onDelete,
}: {
  scope: VercelEnvironmentScope
  variables: Variable[]
  canManage: boolean
  pending: boolean
  loading: boolean
  error: string | null
  onScopeChange: (scope: VercelEnvironmentScope) => void
  onCreate: (input: { key: string; value: string; type: "secret" | "config" }) => Promise<void>
  onReplace: (input: { id: string; value: string }) => Promise<void>
  onDelete: (id: string) => Promise<void>
}) {
  const [key, setKey] = useState("")
  const [value, setValue] = useState("")
  const [type, setType] = useState<"secret" | "config">("secret")
  const [editing, setEditing] = useState<Variable | null>(null)
  const [replacement, setReplacement] = useState("")
  const [deleting, setDeleting] = useState<Variable | null>(null)
  const [saving, setSaving] = useState(false)

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    try {
      await onCreate({ key, value, type })
      setKey("")
      setValue("")
      setType("secret")
    } finally {
      setSaving(false)
    }
  }

  async function replace() {
    if (!editing) return
    setSaving(true)
    try {
      await onReplace({ id: editing.id, value: replacement })
      setEditing(null)
      setReplacement("")
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!deleting) return
    setSaving(true)
    try {
      await onDelete(deleting.id)
      setDeleting(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Environment variables</CardTitle>
        <CardDescription>
          Values are stored by Vercel and are never shown here. Changes apply to the next deployment.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex gap-2" aria-label="Environment scope">
          {(["preview", "production"] as const).map((target) => (
            <Button
              key={target}
              type="button"
              size="sm"
              variant={scope === target ? "default" : "outline"}
              aria-pressed={scope === target}
              onClick={() => onScopeChange(target)}
            >
              {target === "preview" ? "Preview" : "Production"}
            </Button>
          ))}
        </div>

        {loading ? <p className="text-sm text-muted-foreground" role="status">Loading {scope} variables…</p> : null}
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        {!loading && !error && variables.length === 0 ? (
          <p className="text-sm text-muted-foreground">No variables are configured for {scope}.</p>
        ) : null}
        {variables.length > 0 ? (
          <ul className="divide-y rounded-md border">
            {variables.map((variable) => (
              <li key={`${variable.id}-${scope}`} className="flex flex-wrap items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="break-all font-mono text-sm">{variable.key}</p>
                  <p className="text-xs text-muted-foreground">
                    {variable.type === "system" ? "System" : variable.type === "secret" ? "Secret" : "Config"}
                    {variable.branch ? ` · Preview branch: ${variable.branch}` : ""}
                    {variable.managedExternally ? " · Linked resource" : ""}
                    {!variable.editable ? " · Read only" : ""}
                  </p>
                </div>
                {canManage && variable.editable ? (
                  <div className="flex gap-2">
                    <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setEditing(variable)}>Replace value</Button>
                    <Button type="button" size="sm" variant="destructive" disabled={pending} onClick={() => setDeleting(variable)}>Delete</Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        {canManage ? (
          <form onSubmit={(event) => void create(event)} className="grid gap-3 rounded-md border p-4">
            <h3 className="text-sm font-medium">Add a {scope} variable</h3>
            <label className="grid gap-1 text-sm">Key
              <Input value={key} onChange={(event) => setKey(event.currentTarget.value)} autoComplete="off" required maxLength={256} pattern="[A-Za-z_][A-Za-z0-9_]*" />
            </label>
            <label className="grid gap-1 text-sm">Value
              <Input type="password" value={value} onChange={(event) => setValue(event.currentTarget.value)} autoComplete="new-password" required maxLength={65_536} />
            </label>
            <label className="grid gap-1 text-sm">Type
              <select className="h-9 rounded-md border bg-background px-3 text-sm" value={type} onChange={(event) => setType(event.currentTarget.value as "secret" | "config")}>
                <option value="secret">Secret (write only)</option>
                <option value="config">Config (readable in Vercel)</option>
              </select>
            </label>
            <div className="flex justify-end">
              <Button type="submit" disabled={pending || saving || !key || !value} aria-busy={pending || saving}>{pending || saving ? "Saving…" : "Add variable"}</Button>
            </div>
          </form>
        ) : <p className="text-sm text-muted-foreground">Only organization owners and admins can change project variables.</p>}
      </CardContent>

      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open) { setEditing(null); setReplacement("") } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace {editing?.key}</DialogTitle>
            <DialogDescription>Enter a new value for {scope}. The saved value cannot be viewed or prefilled.</DialogDescription>
          </DialogHeader>
          <label className="grid gap-1 text-sm">New value
            <Input type="password" value={replacement} onChange={(event) => setReplacement(event.currentTarget.value)} autoComplete="new-password" required maxLength={65_536} />
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="button" disabled={!replacement || pending || saving} onClick={() => void replace()}>{pending || saving ? "Saving…" : "Replace value"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleting?.key}?</DialogTitle>
            <DialogDescription>This removes the variable from {scope} in Vercel. Other environments are unchanged.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button type="button" variant="destructive" disabled={pending || saving} onClick={() => void remove()}>{pending || saving ? "Deleting…" : "Delete variable"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
