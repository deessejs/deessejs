"use client"

import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "@workspace/ui/components/field"
import {
  FieldGroup,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field-layout"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@workspace/ui/components/navigation-menu"
import { SiteHeader, SiteLogo } from "@workspace/ui/components/site-header"
import { NavSections } from "@/components/headers/nav-sections"
import { SpecimenPanel } from "@/components/design-system/common"

export function FieldSpecimen() {
  return (
    <div className="max-w-lg">
      <FieldSet>
        <FieldLegend>Contact details</FieldLegend>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="field-email">
              <FieldTitle>Email address</FieldTitle>
            </FieldLabel>
            <FieldContent>
              <Input
                id="field-email"
                type="email"
                placeholder="you@example.com"
              />
              <FieldDescription>
                Used for account notifications.
              </FieldDescription>
            </FieldContent>
          </Field>
          <Field data-invalid="true">
            <FieldLabel htmlFor="field-invalid">
              <FieldTitle>Invalid entry</FieldTitle>
            </FieldLabel>
            <FieldContent>
              <Input
                id="field-invalid"
                aria-invalid="true"
                defaultValue="not-an-email"
              />
              <FieldDescription>Enter a valid email address.</FieldDescription>
            </FieldContent>
          </Field>
        </FieldGroup>
      </FieldSet>
    </div>
  )
}
export function InputGroupSpecimen() {
  return (
    <div className="max-w-lg space-y-4">
      <InputGroup>
        <InputGroupAddon>https://</InputGroupAddon>
        <InputGroupInput
          aria-label="Website address"
          placeholder="example.com"
        />
      </InputGroup>
      <InputGroup>
        <InputGroupInput
          aria-label="Search query"
          placeholder="Search projects"
        />
        <InputGroupAddon align="inline-end">
          <Button size="xs" variant="ghost">
            Search
          </Button>
        </InputGroupAddon>
      </InputGroup>
    </div>
  )
}
export function NavigationMenuSpecimen() {
  return (
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuLink asChild>
            <Link href="/design-system">Overview</Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink asChild>
            <Link href="/design-system/components">Components</Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  )
}
export function SiteHeaderSpecimen() {
  return (
    <div className="overflow-hidden rounded-md border border-border">
      <SiteHeader
        brandSlot={
          <Link
            href="/design-system"
            className="flex items-center gap-2 text-sm font-medium"
          >
            <SiteLogo />
            DeesseJS
          </Link>
        }
        mobileBrandSlot={<span className="font-medium">DeesseJS</span>}
        leftSlot={
          <span className="text-sm text-muted-foreground">
            Visual reference
          </span>
        }
        rightSlot={
          <Button size="sm" variant="outline">
            Sign in
          </Button>
        }
        mobileMenuSlot={
          <Link href="/design-system/components">Components</Link>
        }
        mobileActionSlot={<Button size="sm">Sign in</Button>}
      />
    </div>
  )
}
export function MarketingNavigationSpecimen() {
  return (
    <div className="space-y-6">
      <SpecimenPanel title="Desktop navigation">
        <NavSections pathname="/design-system" variant="desktop" />
      </SpecimenPanel>
      <SpecimenPanel title="Mobile navigation">
        <NavSections pathname="/design-system" variant="mobile" />
      </SpecimenPanel>
    </div>
  )
}

export function LabelSpecimen() {
  return (
    <div className="grid max-w-sm gap-2">
      <Label htmlFor="label-reference">Workspace name</Label>
      <Input id="label-reference" placeholder="DeesseJS" />
      <p className="text-sm text-muted-foreground">
        A label stays visibly associated with its control.
      </p>
    </div>
  )
}
