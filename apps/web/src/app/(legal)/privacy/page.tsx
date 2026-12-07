import type { Metadata } from "next"
import { H1, H2, P, Link } from "@workspace/ui/components/typography"
import { APP_CONFIG } from "@/lib/app-config"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How DeesseJS handles account, Playbook signup, and other service data.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy Policy",
    description:
      "How DeesseJS handles account, Playbook signup, and other service data.",
    siteName: APP_CONFIG.name,
    locale: "en_US",
    url: "/privacy",
  },
  twitter: {
    card: "summary",
    title: "Privacy Policy",
    description:
      "How DeesseJS handles account, Playbook signup, and other service data.",
  },
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-16 [&>h2]:mt-10">
      <H1>Privacy Policy</H1>
      <P>
        DeesseJS only stores the data needed to operate the service. We do not
        use third-party advertising trackers or social pixels. Optional Vercel
        Analytics and Speed Insights load only after you opt in via the cookie
        consent banner. Review this section with your counsel before going to
        production in jurisdictions with specific privacy regulations (GDPR,
        CCPA, LGPD, ...).
      </P>

      <H2>Data we collect</H2>
      <P>
        Account email (required, used for sign-in via magic link or the
        better-auth session cookie). Optional GitHub or GitLab username (only if
        you apply for the Open Source or Pro Education programs). Billing data
        for active Pro subscriptions is handled by Stripe and never stored on
        our servers beyond a subscription reference. Optional page-view
        analytics via Vercel Analytics and aggregated performance metrics via
        Vercel Speed Insights, both enabled only after consent. We do not log
        IPs in a way that can identify a user across sessions.
      </P>

      <H2>Playbook signup history</H2>
      <P>
        When you request the Playbook PDF, we store your email address, the
        submission time and request reference, your optional marketing consent
        as submitted, and the email processing outcome. We store the email
        provider reference when one is available. We use this information to
        send the requested PDF and administer the request. Checking the optional
        Playbook updates box adds your address to the Playbook updates topic for
        occasional updates. Leaving it unchecked still permits the requested PDF
        email, and you can unsubscribe from updates using the link in any
        updates email. The stored consent boolean records your form choice; it
        is distinct from the email provider subscription state and does not
        indicate whether your address is currently subscribed. An accepted email
        request means the provider accepted it for processing, not that it
        reached your inbox.
      </P>
      <P>
        You can request deletion of your Playbook signup history by contacting
        the privacy support address below. This is a request route only: no
        automatic expiry schedule is currently configured.
      </P>

      <H2>How we use data</H2>
      <P>
        To operate, secure, and improve the service. Auth email is used to sign
        you in and to send transactional email (password reset, billing receipt,
        critical security notices). We never sell or share data with third
        parties, and we never use it for advertising.
      </P>

      <H2>Cookies</H2>
      <P>
        The cookie categories and your opt-in choices are detailed on our{" "}
        <Link href="/cookies">Cookie Policy</Link>. By default, only strictly
        necessary cookies are set. Analytics and marketing categories are
        disabled until you opt in.
      </P>

      <H2>Your rights</H2>
      <P>
        You can request export or deletion of your account data at any time by
        emailing the address below. We respond within five business days.
      </P>

      <H2>Contact</H2>
      <P>
        For privacy questions, data export, or data deletion requests, email{" "}
        <Link href="mailto:support@deessejs.com?subject=Privacy%20request">
          support@deessejs.com
        </Link>
        .
      </P>
    </div>
  )
}
