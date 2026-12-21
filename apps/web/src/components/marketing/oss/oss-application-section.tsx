import { Section } from "@/components/marketing/section"
import { OssApplicationForm } from "@/components/marketing/oss/oss-application-form"

export function OssApplicationSection() {
  return (
    <Section>
      <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <div className="flex flex-col gap-4 p-6 lg:p-10">
          <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
            Apply now
          </p>
          <h2 className="text-heading-32 font-medium tracking-tight text-balance lg:text-heading-40">
            Tell us about the project.
          </h2>
          <p className="max-w-md text-copy-16 leading-7 text-muted-foreground [&:not(:first-child)]:mt-0">
            Five fields. We reply within five business days with a license file
            scoped to the project.
          </p>
          <ul className="mt-2 flex flex-col gap-2 text-copy-14 text-muted-foreground">
            <li className="flex gap-2">
              <span
                aria-hidden
                className="mt-1 inline-block size-1.5 shrink-0 rounded-full bg-foreground/40"
              />
              The repo must satisfy the four eligibility rules (public, active,
              listed in maintainer file, scoped).
            </li>
            <li className="flex gap-2">
              <span
                aria-hidden
                className="mt-1 inline-block size-1.5 shrink-0 rounded-full bg-foreground/40"
              />
              The license binds to the project. A maintainer change does not
              invalidate it.
            </li>
            <li className="flex gap-2">
              <span
                aria-hidden
                className="mt-1 inline-block size-1.5 shrink-0 rounded-full bg-foreground/40"
              />
              No cash, no co-marketing. The offer is the license.
            </li>
          </ul>
        </div>
        <div className="p-6 lg:p-10">
          <OssApplicationForm />
        </div>
      </div>
    </Section>
  )
}
