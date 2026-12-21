import { useState } from "react"
import { Link2Icon } from "lucide-react"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

export function WebsiteExample() {
  const [website, setWebsite] = useState("example.com")
  const [touched, setTouched] = useState(false)
  const error = touched ? getWebsiteError(website) : null

  return (
    <div className="grid w-full max-w-md gap-2">
      <Label htmlFor="website-url">Website</Label>
      <div className="relative">
        <Link2Icon
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id="website-url"
          type="url"
          inputMode="url"
          autoComplete="url"
          placeholder="https://example.com"
          value={website}
          onChange={(event) => setWebsite(event.currentTarget.value)}
          onBlur={() => setTouched(true)}
          className="pl-9"
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? "website-url-help website-url-error" : "website-url-help"
          }
        />
      </div>
      <p id="website-url-help" className="text-sm text-muted-foreground">
        Include http:// or https://. This example checks the URL format only;
        it does not visit the address.
      </p>
      {error ? (
        <p
          id="website-url-error"
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      ) : touched ? (
        <p role="status" className="text-sm text-muted-foreground">
          URL is well-formed. No request was sent.
        </p>
      ) : null}
    </div>
  )
}

function getWebsiteError(value: string) {
  if (!value.trim()) return "Enter a website URL."

  try {
    const url = new URL(value.trim())
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      !url.hostname
    ) {
      return "Enter a complete http:// or https:// URL."
    }
    return null
  } catch {
    return "Enter a complete URL, such as https://example.com."
  }
}
