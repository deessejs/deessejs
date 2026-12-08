import { eq } from "drizzle-orm"
import { managedReleases } from "../../schema/managed-releases.js"

export const targetIdCondition = (kind: "template" | "block", targetId: string) =>
  kind === "template"
    ? eq(managedReleases.templateId, targetId)
    : eq(managedReleases.blockPublicationId, targetId)
