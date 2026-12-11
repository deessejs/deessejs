import { useState } from "react"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

const phoneCountries = [
  { code: "CA", name: "Canada", callingCode: "1", flag: "🇨🇦" },
  { code: "FR", name: "France", callingCode: "33", flag: "🇫🇷" },
  { code: "DE", name: "Germany", callingCode: "49", flag: "🇩🇪" },
  { code: "GB", name: "United Kingdom", callingCode: "44", flag: "🇬🇧" },
  { code: "US", name: "United States", callingCode: "1", flag: "🇺🇸" },
] as const

type PhoneCountry = (typeof phoneCountries)[number]

export function PhoneNumberExample() {
  const [countryCode, setCountryCode] = useState("FR")
  const [phoneNumber, setPhoneNumber] = useState("6 12 34 56 78")
  const [notice, setNotice] = useState<string | null>(null)

  const country = phoneCountries.find((item) => item.code === countryCode)
  const hasDigits = /\d/.test(phoneNumber)
  const error = !country
    ? "Choose a country to interpret this phone number."
    : !hasDigits
      ? "Enter a phone number."
      : null

  function handlePhoneNumberChange(value: string) {
    setPhoneNumber(value)
    setNotice(null)
  }

  function handlePhoneNumberPaste(value: string) {
    if (!value.trimStart().startsWith("+")) return false

    const match = matchInternationalPrefix(value)
    if (!match) {
      setCountryCode("")
      setPhoneNumber(value)
      setNotice(
        "This example does not recognize that international prefix. Choose a country and enter its national number."
      )
      return true
    }

    if (match.countries.length > 1) {
      setCountryCode("")
      setPhoneNumber(value)
      setNotice(
        `Calling code +${match.callingCode} is shared by ${match.countries.map((item) => item.name).join(" and ")}. Choose the country to continue.`
      )
      return true
    }

    const matchedCountry = match.countries[0]
    if (!matchedCountry) return false

    setCountryCode(matchedCountry.code)
    setPhoneNumber(removeCallingCode(value, matchedCountry.callingCode))
    setNotice(
      `${matchedCountry.name} was selected from the international calling code.`
    )
    return true
  }

  function handleCountryChange(value: string) {
    const nextCountry = phoneCountries.find((item) => item.code === value)
    if (!nextCountry) return

    setCountryCode(nextCountry.code)
    setPhoneNumber(removeCallingCode(phoneNumber, nextCountry.callingCode))
    setNotice(null)
  }

  return (
    <div className="grid w-full max-w-xl gap-3">
      <div className="grid gap-2 sm:grid-cols-[minmax(12rem,0.8fr)_minmax(0,1.2fr)]">
        <div className="grid gap-2">
          <Label htmlFor="phone-country">Country calling code</Label>
          <Select value={countryCode} onValueChange={handleCountryChange}>
            <SelectTrigger id="phone-country" aria-label="Country calling code">
              <SelectValue placeholder="Choose country" />
            </SelectTrigger>
            <SelectContent>
              {phoneCountries.map((option) => (
                <SelectItem key={option.code} value={option.code}>
                  <span aria-hidden="true">{option.flag}</span>
                  <span>{option.name}</span>
                  <span className="text-muted-foreground">
                    +{option.callingCode}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="phone-number">Phone number</Label>
          <Input
            id="phone-number"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="6 12 34 56 78"
            value={phoneNumber}
            onChange={(event) =>
              handlePhoneNumberChange(event.currentTarget.value)
            }
            onPaste={(event) => {
              if (
                handlePhoneNumberPaste(
                  event.clipboardData.getData("text/plain")
                )
              ) {
                event.preventDefault()
              }
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={
              error
                ? "phone-number-help phone-number-error"
                : "phone-number-help"
            }
          />
        </div>
      </div>

      <p
        id="phone-number-help"
        className="text-sm text-muted-foreground"
      >
        Paste a supported international prefix to select its country. +1 is
        shared by the U.S. and Canada, so this example asks you to choose one.
        It checks only that a country and at least one digit are present. It
        does not validate number length, assignment, or reachability.
      </p>
      {error && (
        <p
          id="phone-number-error"
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}
      {country && (
        <p className="text-sm text-muted-foreground">
          Selected: {country.flag} {country.name} (+{country.callingCode})
        </p>
      )}
    </div>
  )
}

function matchInternationalPrefix(value: string) {
  const digits = value.trim().slice(1).replace(/^\s+/, "")
  const matches = phoneCountries
    .filter((item) => digits.startsWith(item.callingCode))
    .sort((left, right) => right.callingCode.length - left.callingCode.length)
  const longestCode = matches[0]?.callingCode

  if (!longestCode) return null

  return {
    callingCode: longestCode,
    countries: matches.filter((item) => item.callingCode === longestCode),
  }
}

function removeCallingCode(
  value: string,
  callingCode: PhoneCountry["callingCode"]
) {
  const trimmed = value.trim()
  if (!trimmed.startsWith("+")) return value

  let remainder = trimmed.slice(1)
  for (const digit of callingCode) {
    remainder = remainder.replace(/^\s+/, "")
    if (!remainder.startsWith(digit)) return value
    remainder = remainder.slice(1)
  }

  return remainder.replace(/^[\s().-]+/, "")
}
