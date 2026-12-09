export function AdminOverview() {
  return (
    <section className="max-w-2xl rounded-lg border bg-card text-card-foreground">
      <header className="grid gap-1 border-b p-6">
        <h2 className="font-semibold">Your admin dashboard is ready</h2>
        <p className="text-sm text-muted-foreground">Your workspace</p>
      </header>
      <div className="p-6 text-sm leading-6 text-muted-foreground">
        Pages configured by your application appear in this dashboard.
      </div>
    </section>
  )
}
