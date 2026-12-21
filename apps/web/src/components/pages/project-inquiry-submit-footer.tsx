import { Button } from "@workspace/ui/components/button"

export function ProjectInquirySubmitFooter({
  state,
  isSubmitting,
}: {
  state: { kind: "idle" | "success" | "error"; message: string }
  isSubmitting: boolean
}) {
  return (
    <div className="flex flex-col items-start gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
      <p
        role="status"
        aria-live="polite"
        className={
          state.kind === "error"
            ? "text-copy-13 text-destructive"
            : "text-copy-13 text-muted-foreground"
        }
      >
        {state.message || "We will follow up in a few days."}
      </p>
      <Button
        type="submit"
        disabled={isSubmitting || state.kind === "success"}
      >
        {isSubmitting
          ? "Submitting…"
          : state.kind === "success"
            ? "Inquiry sent"
            : "Send inquiry"}
      </Button>
    </div>
  )
}
