export function HostedProjectReady({ projectId }: { projectId: string }) {
  return (
    <p className="rounded-md border p-4 text-sm" role="status">
      Hosting is ready. Vercel project <code>{projectId}</code> is linked to
      this Deesse project.
    </p>
  )
}
