import type { Metadata } from "next"

import { Enterprise } from "@/components/pages/enterprise"

const title = "Enterprise software engineering | DeesseJS"
const description =
  "Build mobile applications, SaaS products, APIs, packages, SDKs, and MCP integrations with senior DeesseJS engineers."

export const metadata: Metadata = {
  title,
  description,
  robots: { index: true, follow: true },
  alternates: { canonical: "/enterprise" },
  openGraph: { type: "website", url: "/enterprise", title, description },
  twitter: { card: "summary_large_image", title, description },
}

export default function EnterprisePage() {
  return (
    <>
      <Enterprise.JsonLd />
      <Enterprise.Hero />
      <Enterprise.Trust />
      <Enterprise.Technology />
      <Enterprise.Personas />
      <Enterprise.ProofPoints />
      <Enterprise.EngagementModels />
      <Enterprise.EngineeringStandards />
      <Enterprise.Process />
      <Enterprise.Inquiry />
      <Enterprise.FAQ />
      <Enterprise.FinalCta />
    </>
  )
}
