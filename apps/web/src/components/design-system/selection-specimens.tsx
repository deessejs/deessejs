"use client"

import { useState } from "react"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"

export function CheckboxSpecimen() {
  const [checked, setChecked] = useState(true)
  return (
    <div className="grid max-w-xl gap-4">
      <label className="flex items-center gap-3">
        <Checkbox
          checked={checked}
          onCheckedChange={(value) => setChecked(value === true)}
        />
        <span className="text-sm">Include documentation</span>
      </label>
      <label className="flex items-center gap-3">
        <Checkbox />
        <span className="text-sm">Send release notes</span>
      </label>
      <label className="flex items-center gap-3">
        <Checkbox disabled />
        <span className="text-sm text-muted-foreground">
          Unavailable option
        </span>
      </label>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {checked ? "Documentation included" : "Documentation excluded"}
      </p>
    </div>
  )
}

export function SelectSpecimen() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Select defaultValue="starter">
        <SelectTrigger aria-label="Plan">
          <SelectValue placeholder="Choose a plan" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="starter">Starter</SelectItem>
          <SelectItem value="team">Team</SelectItem>
          <SelectItem value="enterprise" disabled>
            Enterprise, unavailable
          </SelectItem>
        </SelectContent>
      </Select>
      <Select defaultValue="team" disabled>
        <SelectTrigger aria-label="Disabled plan">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="team">Team</SelectItem>
        </SelectContent>
      </Select>
      <Select defaultValue="starter">
        <SelectTrigger size="sm" aria-label="Compact plan">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="starter">Starter</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}

export function SwitchSpecimen() {
  return (
    <div className="grid max-w-lg gap-4">
      <label className="flex items-center justify-between gap-5">
        <span className="text-sm">Enable notifications</span>
        <Switch defaultChecked aria-label="Enable notifications" />
      </label>
      <label className="flex items-center justify-between gap-5">
        <span className="text-sm">Enable updates</span>
        <Switch aria-label="Enable updates" />
      </label>
      <label className="flex items-center justify-between gap-5 text-muted-foreground">
        <span className="text-sm">Unavailable setting</span>
        <Switch disabled aria-label="Unavailable setting" />
      </label>
    </div>
  )
}
