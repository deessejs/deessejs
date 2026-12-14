import { useMemo, useState } from "react"
import { enGB, enUS, fr, de } from "react-day-picker/locale"
import { CalendarIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Calendar } from "@workspace/ui/components/calendar"
import { Label } from "@workspace/ui/components/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"

const calendarLocales = { enGB, enUS, fr, de }

function getCalendarLocale(language: string) {
  if (language.toLowerCase().startsWith("fr")) return calendarLocales.fr
  if (language.toLowerCase().startsWith("de")) return calendarLocales.de
  if (language.toLowerCase().startsWith("en-gb")) return calendarLocales.enGB
  return calendarLocales.enUS
}

function dateOnlyToDate(value: string) {
  const [yearText, monthText, dayText] = value.split("-")
  if (!yearText || !monthText || !dayText) return undefined
  return new Date(Number(yearText), Number(monthText) - 1, Number(dayText))
}

function dateToDateOnly(value: Date) {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, "0")
  const day = String(value.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function DateOfBirthExample() {
  const [dateOnly, setDateOnly] = useState("")
  const [open, setOpen] = useState(false)
  const [touched, setTouched] = useState(false)
  const language = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().locale,
    []
  )
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(language, {
        dateStyle: "long",
        timeZone: "UTC",
      }),
    [language]
  )
  const locale = getCalendarLocale(language)
  const selectedDate = dateOnlyToDate(dateOnly)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const error = touched && !dateOnly ? "Enter a date of birth." : null

  const displayDate = selectedDate
    ? dateFormatter.format(new Date(`${dateOnly}T00:00:00Z`))
    : null

  return (
    <div className="grid w-full max-w-sm gap-2">
      <Label htmlFor="date-of-birth">Date of birth</Label>
      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen)
          if (!nextOpen) setTouched(true)
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id="date-of-birth"
            type="button"
            variant="outline"
            aria-invalid={Boolean(error)}
            aria-describedby={
              error
                ? "date-of-birth-help date-of-birth-error"
                : "date-of-birth-help"
            }
            className="w-full justify-start text-left font-normal"
          >
            <CalendarIcon aria-hidden="true" />
            {displayDate ?? (
              <span className="text-muted-foreground">Choose a date</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            autoFocus
            selected={selectedDate}
            onSelect={(value) => {
              setDateOnly(value ? dateToDateOnly(value) : "")
              setOpen(false)
            }}
            disabled={{ after: today }}
            locale={locale}
            aria-label="Choose date of birth"
          />
        </PopoverContent>
      </Popover>
      <p id="date-of-birth-help" className="text-sm text-muted-foreground">
        Choose today or a past date. The selected value is stored without a time
        or time zone.
      </p>
      {error && (
        <p
          id="date-of-birth-error"
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {selectedDate && (
        <p role="status" className="text-sm text-muted-foreground">
          Date-only value: <code>{dateOnly}</code>
        </p>
      )}
    </div>
  )
}
