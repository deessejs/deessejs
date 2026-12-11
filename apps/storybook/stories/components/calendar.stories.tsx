import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState, type ComponentProps } from "react"
import type { DateRange as DayPickerDateRange } from "react-day-picker"
import { Calendar } from "@workspace/ui/components/calendar"

const meta = {
  title: "Components/Calendar",
  component: Calendar,
  tags: ["!autodocs"],
  argTypes: {
    buttonVariant: {
      control: "inline-radio",
      options: ["ghost", "outline"],
    },
    captionLayout: {
      control: "select",
      options: ["label", "dropdown", "dropdown-months", "dropdown-years"],
    },
    numberOfMonths: {
      control: { type: "number", min: 1, max: 3, step: 1 },
    },
    showOutsideDays: { control: "boolean" },
  },
} satisfies Meta<typeof Calendar>

export default meta
type Story = StoryObj<typeof meta>

type CalendarControls = Pick<
  ComponentProps<typeof Calendar>,
  "buttonVariant" | "captionLayout" | "numberOfMonths" | "showOutsideDays"
>

export const SingleDate: Story = {
  name: "Single date",
  args: {
    buttonVariant: "ghost",
    captionLayout: "label",
    numberOfMonths: 1,
    showOutsideDays: true,
  },
  render: ({ buttonVariant, captionLayout, numberOfMonths, showOutsideDays }) => (
    <SingleDateCalendar
      buttonVariant={buttonVariant}
      captionLayout={captionLayout}
      numberOfMonths={numberOfMonths}
      showOutsideDays={showOutsideDays}
    />
  ),
}

export const DateRange: Story = {
  name: "Date range",
  render: () => <DateRangeCalendar />,
}

export const MultipleDates: Story = {
  name: "Multiple dates",
  render: () => <MultipleDatesCalendar />,
}

export const DisabledDates: Story = {
  name: "Disabled dates",
  render: () => <DisabledDatesCalendar />,
}

function SingleDateCalendar({
  buttonVariant,
  captionLayout,
  numberOfMonths,
  showOutsideDays,
}: CalendarControls) {
  const [selected, setSelected] = useState<Date | undefined>(
    () => new Date(2026, 5, 15)
  )

  return (
    <Calendar
      mode="single"
      defaultMonth={new Date(2026, 5, 1)}
      selected={selected}
      onSelect={setSelected}
      buttonVariant={buttonVariant}
      captionLayout={captionLayout}
      numberOfMonths={numberOfMonths}
      showOutsideDays={showOutsideDays}
      aria-label="Choose a date"
    />
  )
}

function DateRangeCalendar() {
  const [selected, setSelected] = useState<DayPickerDateRange | undefined>({
    from: new Date(2026, 5, 8),
    to: new Date(2026, 5, 12),
  })

  return (
    <Calendar
      mode="range"
      defaultMonth={new Date(2026, 5, 1)}
      selected={selected}
      onSelect={setSelected}
      numberOfMonths={2}
      aria-label="Choose a date range"
    />
  )
}

function MultipleDatesCalendar() {
  const [selected, setSelected] = useState<Date[] | undefined>([
    new Date(2026, 5, 8),
    new Date(2026, 5, 15),
    new Date(2026, 5, 22),
  ])

  return (
    <Calendar
      mode="multiple"
      defaultMonth={new Date(2026, 5, 1)}
      selected={selected}
      onSelect={setSelected}
      aria-label="Choose multiple dates"
    />
  )
}

function DisabledDatesCalendar() {
  const [selected, setSelected] = useState<Date | undefined>(
    () => new Date(2026, 5, 15)
  )

  return (
    <Calendar
      mode="single"
      defaultMonth={new Date(2026, 5, 1)}
      selected={selected}
      onSelect={setSelected}
      disabled={{ dayOfWeek: [0, 6] }}
      aria-label="Weekdays only calendar"
    />
  )
}
