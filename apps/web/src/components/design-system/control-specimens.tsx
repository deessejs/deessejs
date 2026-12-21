"use client"

import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { SourceLink, SourceNote, SpecimenPanel } from "@/components/design-system/common"

const buttonVariants = [
  "default",
  "secondary",
  "outline",
  "ghost",
  "destructive",
  "link",
] as const
const buttonSizes = ["xs", "sm", "default", "lg"] as const

export function ButtonSpecimen() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Variants">
        <div className="flex flex-wrap gap-3">
          {buttonVariants.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant === "destructive"
                ? "Delete project"
                : variant[0]?.toUpperCase() + variant.slice(1)}
            </Button>
          ))}
        </div>
      </SpecimenPanel>
      <SpecimenPanel title="Sizes and icon buttons">
        <div className="flex flex-wrap items-center gap-3">
          {buttonSizes.map((size) => (
            <Button key={size} size={size}>
              {size}
            </Button>
          ))}
          {(["icon-xs", "icon-sm", "icon", "icon-lg"] as const).map((size) => (
            <Button
              key={size}
              size={size}
              variant="outline"
              aria-label={`Add item, ${size}`}
            >
              <span aria-hidden="true">+</span>
            </Button>
          ))}
        </div>
      </SpecimenPanel>
      <SpecimenPanel title="Disabled and keyboard focus">
        <div className="flex flex-wrap gap-3">
          <Button disabled>Unavailable</Button>
          <Button variant="destructive" disabled>
            Delete unavailable
          </Button>
          <Button>Tab to inspect focus</Button>
        </div>
        <SourceNote>
          The shared button focus treatment follows its control styles. Compare
          its semantic color roles with the{" "}
          <SourceLink href="/design-system/foundations/color">
            color foundation
          </SourceLink>
          .
        </SourceNote>
      </SpecimenPanel>
    </div>
  )
}

export function BadgeSpecimen() {
  const variants = [
    "default",
    "secondary",
    "destructive",
    "outline",
    "ghost",
    "link",
    "success",
    "warning",
  ] as const
  return (
    <SpecimenPanel title="Variants">
      <div className="flex flex-wrap gap-3">
        {variants.map((variant) => (
          <Badge key={variant} variant={variant}>
            {variant === "success"
              ? "Ready"
              : variant === "warning"
                ? "Needs review"
                : variant[0]?.toUpperCase() + variant.slice(1)}
          </Badge>
        ))}
      </div>
    </SpecimenPanel>
  )
}

export function CardSpecimen() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Workspace settings</CardTitle>
          <CardDescription>Manage members and project details.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            A card keeps related content together.
          </p>
        </CardContent>
        <CardFooter>
          <Button variant="outline">Open settings</Button>
        </CardFooter>
      </Card>
      <Card size="sm">
        <CardHeader>
          <CardTitle>Compact summary</CardTitle>
          <CardDescription>Small card spacing</CardDescription>
        </CardHeader>
        <CardContent>
          <Badge variant="success">Ready</Badge>
        </CardContent>
      </Card>
    </div>
  )
}

export function InputSpecimen() {
  return (
    <div className="grid max-w-xl gap-5">
      <div className="space-y-2">
        <Label htmlFor="reference-name">Project name</Label>
        <Input id="reference-name" placeholder="My project" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="reference-invalid">Invalid value</Label>
        <Input
          id="reference-invalid"
          aria-invalid="true"
          defaultValue="invalid@"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="reference-disabled">Disabled</Label>
        <Input id="reference-disabled" disabled placeholder="Not available" />
      </div>
    </div>
  )
}

export function TextareaSpecimen() {
  return (
    <div className="grid max-w-xl gap-5">
      <div className="space-y-2">
        <Label htmlFor="reference-description">Description</Label>
        <Textarea
          id="reference-description"
          placeholder="Add a short description"
        />
      </div>
      <Textarea
        aria-label="Invalid note"
        aria-invalid="true"
        defaultValue="Please review this entry."
      />
      <Textarea
        aria-label="Disabled note"
        disabled
        placeholder="Not available"
      />
    </div>
  )
}
