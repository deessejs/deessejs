import { ProjectInquiryForm } from "@/components/pages/project-inquiry-form"

/** Compact enterprise introduction beside the production inquiry form. */
export function Hero() {
  return (
    <section
      id="inquiry"
      className="grid grid-cols-1 gap-10 border-b border-border p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,560px)] md:gap-12 md:px-10 md:py-12 lg:px-14 lg:py-14"
      aria-labelledby="enterprise-title"
    >
      <div className="flex flex-col gap-5 md:pt-1">
        <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
          DeesseJS for enterprise
        </p>
        <h1
          id="enterprise-title"
          className="text-heading-40 font-medium tracking-tight text-balance sm:text-heading-48 lg:text-heading-56 [&:not(:first-child)]:mt-0"
        >
          Build what moves your business forward.
        </h1>
        <p className="max-w-xl text-copy-16 leading-7 text-muted-foreground [&:not(:first-child)]:mt-0">
          Turn an opportunity into a working product faster. Start from a proven
          foundation, shape it around your business, and keep growing with
          software your team owns.
        </p>
        <p className="border-t border-border pt-4 text-copy-13 leading-6 text-muted-foreground">
          Mutual NDA available before the first call <span aria-hidden>·</span>{" "}
          DPA on request <span aria-hidden>·</span> Your code stays in your
          repository.
        </p>
      </div>
      <div className="border border-border bg-background p-5 sm:p-6">
        <div className="mb-5 border-b border-border pb-4">
          <p className="text-label-13 tracking-wider text-muted-foreground uppercase">
            Project inquiry
          </p>
          <h2 className="mt-2 text-heading-24 tracking-tight [&:not(:first-child)]:mt-2">
            Tell us what you are building.
          </h2>
          <p className="mt-1 text-copy-13 text-muted-foreground">
            We will follow up in a few days.
          </p>
        </div>
        <ProjectInquiryForm idPrefix="enterprise-project-inquiry" />
      </div>
    </section>
  )
}
