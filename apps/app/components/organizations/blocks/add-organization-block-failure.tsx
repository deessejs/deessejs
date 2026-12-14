export function AddOrganizationBlockFailure({
  message,
}: {
  message: string | null
}) {
  if (!message) return null
  return (
    <p className="text-sm text-destructive" role="alert">
      {message}
    </p>
  )
}
