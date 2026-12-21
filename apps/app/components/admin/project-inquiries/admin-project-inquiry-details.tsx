import type { ReactNode } from "react"
import Link from "next/link"
import type { ProjectInquiry } from "@/hooks/admin/use-project-inquiries"

export function CompanyDetails({ inquiry }: { inquiry: ProjectInquiry }) {
  if (!inquiry.companyName && !inquiry.companySize && !inquiry.companyWebsite) {
    return null
  }
  return (
    <section className="grid gap-4 border-t pt-4 sm:grid-cols-2">
      <h3 className="font-semibold sm:col-span-2">Company</h3>
      {inquiry.companyName ? (
        <Detail label="Name">{inquiry.companyName}</Detail>
      ) : null}
      {inquiry.companySize ? (
        <Detail label="Size">{inquiry.companySize}</Detail>
      ) : null}
      {inquiry.companyWebsite ? (
        <Detail label="Website">
          <Link
            className="break-all underline underline-offset-4"
            href={inquiry.companyWebsite}
            target="_blank"
            rel="noreferrer"
          >
            {inquiry.companyWebsite}
          </Link>
        </Detail>
      ) : null}
    </section>
  )
}

export function Detail({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <p className="text-sm font-medium">{label}</p>
      <div className="min-w-0 text-sm text-muted-foreground">{children}</div>
    </div>
  )
}
