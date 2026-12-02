import { mailer, templates } from "@workspace/email"
import { serverEnv } from "@workspace/env/server"
import { logger } from "../constants/logger.js"

export interface ProjectInquiryEmailData {
  fullName: string
  workEmail: string
  projectTypes: string[]
  message: string
  companyName: string | null
  companySize: string | null
  companyWebsite: string | null
}

type Delivery = {
  kind: "acknowledgement" | "support_notification"
  send: () => ReturnType<typeof mailer.send>
}

/**
 * Attempt both notifications after the inquiry transaction commits.
 * Failures are logged for manual recovery and must never reject the saved inquiry.
 */
export async function sendProjectInquiryEmails(
  inquiry: ProjectInquiryEmailData,
  inquiryId: string,
  requestId: string,
): Promise<void> {
  const emailValues = { ...inquiry, inquiryId }
  const deliveries: Delivery[] = [
    {
      kind: "acknowledgement",
      send: () =>
        mailer.send({
          to: inquiry.workEmail,
          subject: "We received your DeesseJS project inquiry",
          react: templates.ProjectInquiryAcknowledgement(emailValues),
        }),
    },
    {
      kind: "support_notification",
      send: () =>
        mailer.send({
          to: serverEnv.PROJECT_INQUIRY_SUPPORT_EMAIL,
          subject: `New project inquiry from ${inquiry.fullName}`,
          replyTo: inquiry.workEmail,
          react: templates.ProjectInquiryNotification(emailValues),
        }),
    },
  ]

  await Promise.all(
    deliveries.map(async ({ kind, send }) => {
      try {
        const result = await send()
        if ("error" in result) throw new Error(result.error)
      } catch (error) {
        logger.error("project_inquiry_email_delivery_failed", error, {
          requestId,
          inquiryId,
          kind,
          manualResendRequired: true,
        })
      }
    }),
  )
}
