import { Heading, Link, Section, Text } from "@react-email/components"

import { BaseLayout } from "@/templates/layout.js"

export interface ProjectInquiryEmailProps {
  fullName: string
  workEmail: string
  projectTypes: string[]
  message: string
  companyName: string | null
  companySize: string | null
  companyWebsite: string | null
  inquiryId: string
}

export function ProjectInquiryAcknowledgement({
  fullName,
}: ProjectInquiryEmailProps) {
  return (
    <BaseLayout preview="We received your project inquiry">
      <Heading className="text-xl font-semibold text-gray-900">
        Thanks for getting in touch, {fullName}
      </Heading>
      <Text className="text-sm leading-6 text-gray-700">
        Your project inquiry is with our team. We will review it and follow up
        in a few days to discuss the next steps.
      </Text>
      <Text className="text-sm leading-6 text-gray-700">
        If you need to add context, reply to this email.
      </Text>
    </BaseLayout>
  )
}

export function ProjectInquiryNotification({
  fullName,
  workEmail,
  projectTypes,
  message,
  companyName,
  companySize,
  companyWebsite,
  inquiryId,
}: ProjectInquiryEmailProps) {
  return (
    <BaseLayout preview={`New project inquiry from ${fullName}`}>
      <Heading className="text-xl font-semibold text-gray-900">
        New project inquiry
      </Heading>
      <Text className="text-sm text-gray-700">Inquiry ID: {inquiryId}</Text>
      <Section>
        <Text className="text-sm text-gray-700">Name: {fullName}</Text>
        <Text className="text-sm text-gray-700">
          Work email: <Link href={`mailto:${workEmail}`}>{workEmail}</Link>
        </Text>
        {companyName && (
          <Text className="text-sm text-gray-700">Company: {companyName}</Text>
        )}
        {Boolean(companySize) && (
          <Text className="text-sm text-gray-700">
            Company size: {companySize}
          </Text>
        )}
        {companyWebsite && (
          <Text className="text-sm text-gray-700">
            Website: {companyWebsite}
          </Text>
        )}
        <Text className="text-sm text-gray-700">
          Project types: {projectTypes.join(", ")}
        </Text>
        <Text className="text-sm text-gray-700">Description:</Text>
        <Text className="text-sm leading-6 whitespace-pre-wrap text-gray-700">
          {message}
        </Text>
      </Section>
    </BaseLayout>
  )
}
