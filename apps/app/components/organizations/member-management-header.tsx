export function MemberManagementHeader({
  failure,
}: {
  failure?: string | null
} = {}) {
  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Members</h1>
        <p className="text-sm text-muted-foreground">
          See who belongs to this organization and manage invitations.
        </p>
      </header>
      {failure ? (
        <p className="text-sm text-destructive" role="alert">
          {failure}
        </p>
      ) : null}
    </>
  )
}
