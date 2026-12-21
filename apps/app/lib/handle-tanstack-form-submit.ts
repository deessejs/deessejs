import type { FormEvent } from "react"

export function handleTanStackFormSubmit(
  event: FormEvent<HTMLFormElement>,
  submit: () => void
) {
  event.preventDefault()
  submit()
}
