import { Button } from "@workspace/ui/components/button"
import { RowsSkeleton } from "@/components/loading/page-skeleton"

export function LinkedAccountsStatus({
  loading,
  error,
  canRetry,
  onRetry,
}: {
  loading: boolean
  error: string | undefined
  canRetry: boolean
  onRetry: () => void
}) {
  if (loading) {
    return <RowsSkeleton label="Loading linked accounts" count={2} />
  }

  if (!error) return null

  return (
    <div role="alert" className="flex items-center justify-between gap-3">
      <p className="text-sm text-destructive">{error}</p>
      {canRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  )
}
