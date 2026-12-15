import {
  AccordionSpecimen,
  AvatarSpecimen,
  BreadcrumbSpecimen,
  CollapsibleSpecimen,
  SeparatorSpecimen,
  SkeletonSpecimen,
  TabsSpecimen,
  TypographySpecimen,
} from "@/components/design-system/composition-specimens"
import {
  BadgeSpecimen,
  ButtonSpecimen,
  CardSpecimen,
  InputSpecimen,
  TextareaSpecimen,
} from "@/components/design-system/control-specimens"
import {
  CheckboxSpecimen,
  SelectSpecimen,
  SwitchSpecimen,
} from "@/components/design-system/selection-specimens"
import {
  CommandSpecimen,
  DialogSpecimen,
  DropdownSpecimen,
  PopoverSpecimen,
  SheetSpecimen,
  ToastSpecimen,
  TooltipSpecimen,
} from "@/components/design-system/overlay-specimens"
import {
  FieldSpecimen,
  InputGroupSpecimen,
  LabelSpecimen,
  MarketingNavigationSpecimen as WebNavigationSpecimen,
  NavigationMenuSpecimen,
  SiteHeaderSpecimen,
} from "@/components/design-system/special-specimens"
import {
  BubbleSpecimen,
  CarouselSpecimen,
  MessageSpecimen,
  SidebarSpecimen,
  TableSpecimen,
} from "@/components/design-system/conversation-specimens"
import { CodeBlockSpecimen } from "@/components/design-system/code-block-specimen"
import type { ComponentSlug } from "@/components/design-system/data"
import { getComponentUsage } from "@/components/design-system/component-usage"
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@workspace/ui/components/code-block"

const specimens = {
  accordion: AccordionSpecimen,
  avatar: AvatarSpecimen,
  badge: BadgeSpecimen,
  breadcrumb: BreadcrumbSpecimen,
  bubble: BubbleSpecimen,
  button: ButtonSpecimen,
  card: CardSpecimen,
  carousel: CarouselSpecimen,
  "code-block": CodeBlockSpecimen,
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

export function ComponentSpecimenScreen({ slug }: { slug: ComponentSlug }) {
  const Specimen = specimens[slug]
  const usage = getComponentUsage(slug)
  const code = `${usage.imports}\n\nexport function Example() {\n  return (\n${usage.example
    .split("\n")
    .map((line) => `    ${line}`)
    .join("\n")}\n  )\n}`

  return (
    <div className="min-w-0 space-y-8">
      <div className="min-w-0 overflow-x-clip">
        <Specimen />
      </div>
      <section
        aria-labelledby="component-usage-heading"
        className="min-w-0 space-y-3"
      >
        <div>
          <h2 id="component-usage-heading" className="text-heading-20">
            Usage example
          </h2>
          <p className="mt-1 text-copy-14 text-muted-foreground">
            Copy this example and adapt it to your project.
          </p>
        </div>
        <CodeBlock>
          <CodeBlockHeader>
            <CodeBlockTitle>{slug}.tsx</CodeBlockTitle>
            <CodeBlockActions>
              <CodeBlockCopyButton value={code} />
            </CodeBlockActions>
          </CodeBlockHeader>
          <CodeBlockContent>{code}</CodeBlockContent>
        </CodeBlock>
      </section>
    </div>
  )
}
