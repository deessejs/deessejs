import { CoreInternalError } from "../errors/index.js"
import { mailer, templates } from "@workspace/email"
import { serverEnv } from "@workspace/env/server"

export interface ProjectInquiryEmailData {
  fullName: string
  workEmail: string
  projectTypes: string[]
  message: string
  companyName: string | null
  companySize: string | null
  companyWebsite: string | null
}

type DeliveryKind = "acknowledgement" | "support_notification"

export type ProjectInquiryEmailFailure = {
  requestId: string
  inquiryId: string
  kind: DeliveryKind
  manualResendRequired: true
}

/** Deliver both notifications after persistence without rejecting a saved inquiry. */
export async function sendProjectInquiryEmails(
  inquiry: ProjectInquiryEmailData,
  inquiryId: string,
  requestId: string,
  onFailure: (error: unknown, context: ProjectInquiryEmailFailure) => void
): Promise<void> {
  const emailValues = { ...inquiry, inquiryId }
  const deliveries: Array<{
    kind: DeliveryKind
    send: () => ReturnType<typeof mailer.send>
  }> = [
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
        if ("error" in result) throw new CoreInternalError(result.error)
      } catch (error) {
        onFailure(error, {
          requestId,
          inquiryId,
          kind,
          manualResendRequired: true,
        })
      }
    })
  )
}
