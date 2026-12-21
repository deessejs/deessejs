import type { Metadata } from "next"

import { clientEnv } from "@workspace/env/client"
import { Pricing } from "@/components/pages/pricing"
import { ProjectInquiryForm } from "@/components/pages/project-inquiry-form"
import { submitProjectInquiry } from "@/app/(marketing)/actions"

export const metadata: Metadata = {
  title: "Pricing",
  description: "Community is free. Pro is $20. Enterprise pricing is custom.",
}

export default function PricingPage() {
  // Resolve the apps/app organization billing URL server-side so the CTA
  // is a fully-formed absolute URL by the time it reaches the browser.
  // Same convention as the site header's cross-app links: env
  // defaults to `http://localhost:3001/signup` in dev and
  // `https://app.deessejs.com/signup` in prod; previews can be
  // overridden via Vercel-related-projects wiring.
  const signupHref = new URL(
    "/organizations?intent=pro",
    clientEnv.NEXT_PUBLIC_APP_URL
  ).toString()

  return (
    <>
      <Pricing.JsonLd />
      <Pricing.Hero />
      <Pricing.LicenseTypes proHref={signupHref} />
      <Pricing.TechStack />
      <Pricing.Comparison />
      <Pricing.Personas />
      <Pricing.EnterpriseReady
        inquiryForm={
          <ProjectInquiryForm
            idPrefix="pricing-project-inquiry"
            onSubmit={submitProjectInquiry}
          />
        }
      />
      <Pricing.FAQ />
      <Pricing.FinalCta signupHref={signupHref} />
    </>
  )
}
