"use client"

import {
  AccordionSpecimen,
  AvatarSpecimen,
  BreadcrumbSpecimen,
  CollapsibleSpecimen,
  SeparatorSpecimen,
  SkeletonSpecimen,
  TabsSpecimen,
  TypographySpecimen,
} from "./composition-specimens"
import {
  BadgeSpecimen,
  ButtonSpecimen,
  CardSpecimen,
  InputSpecimen,
  TextareaSpecimen,
} from "./control-specimens"
import {
  CheckboxSpecimen,
  SelectSpecimen,
  SwitchSpecimen,
} from "./selection-specimens"
import {
  CommandSpecimen,
  DialogSpecimen,
  DropdownSpecimen,
  PopoverSpecimen,
  SheetSpecimen,
  ToastSpecimen,
  TooltipSpecimen,
} from "./overlay-specimens"
import {
  FieldSpecimen,
  InputGroupSpecimen,
  LabelSpecimen,
  MarketingNavigationSpecimen as WebNavigationSpecimen,
  NavigationMenuSpecimen,
  SiteHeaderSpecimen,
} from "./special-specimens"
import {
  BubbleSpecimen,
  CarouselSpecimen,
  MessageSpecimen,
  SidebarSpecimen,
  TableSpecimen,
} from "./conversation-specimens"
import type { ComponentSlug } from "./data"

const specimens = {
  accordion: AccordionSpecimen,
  avatar: AvatarSpecimen,
  badge: BadgeSpecimen,
  breadcrumb: BreadcrumbSpecimen,
  bubble: BubbleSpecimen,
  button: ButtonSpecimen,
  card: CardSpecimen,
  carousel: CarouselSpecimen,
  checkbox: CheckboxSpecimen,
  collapsible: CollapsibleSpecimen,
  command: CommandSpecimen,
  dialog: DialogSpecimen,
  "dropdown-menu": DropdownSpecimen,
  field: FieldSpecimen,
  input: InputSpecimen,
  "input-group": InputGroupSpecimen,
  label: LabelSpecimen,
  message: MessageSpecimen,
  "navigation-menu": NavigationMenuSpecimen,
  popover: PopoverSpecimen,
  select: SelectSpecimen,
  separator: SeparatorSpecimen,
  sheet: SheetSpecimen,
  sidebar: SidebarSpecimen,
  "site-header": SiteHeaderSpecimen,
  skeleton: SkeletonSpecimen,
  sonner: ToastSpecimen,
  switch: SwitchSpecimen,
  tabs: TabsSpecimen,
  textarea: TextareaSpecimen,
  tooltip: TooltipSpecimen,
  typography: TypographySpecimen,
  "marketing-navigation": WebNavigationSpecimen,
  table: TableSpecimen,
} satisfies Record<ComponentSlug, React.ComponentType>

export function ComponentSpecimenPage({ slug }: { slug: ComponentSlug }) {
  const Specimen = specimens[slug]
  return <Specimen />
}
