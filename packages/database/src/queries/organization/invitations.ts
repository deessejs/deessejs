import { and, desc, eq, sql } from "drizzle-orm"

import { db } from "../../client.js"

import { invitation, organization, user } from "../../schema/index.js"

export async function listPendingOrganizationInvitations(organizationId: string) {
  return db
    .select({
      id: invitation.id,
      email: invitation.email,
      status: invitation.status,
      createdAt: invitation.createdAt,
      expiresAt: invitation.expiresAt,
      inviterName: user.name,
    })
    .from(invitation)
    .innerJoin(user, eq(invitation.inviterId, user.id))
    .where(and(eq(invitation.organizationId, organizationId), eq(invitation.status, "pending")))
    .orderBy(desc(invitation.createdAt))
    .limit(100)
}

export async function listPendingInvitationsForEmail(email: string) {
  return db
    .select({
      id: invitation.id,
      organizationName: organization.name,
      organizationSlug: organization.slug,
      role: invitation.role,
      inviterName: user.name,
      expiresAt: invitation.expiresAt,
    })
    .from(invitation)
    .innerJoin(organization, eq(invitation.organizationId, organization.id))
    .innerJoin(user, eq(invitation.inviterId, user.id))
    .where(and(sql`lower(${invitation.email}) = lower(${email})`, eq(invitation.status, "pending")))
    .orderBy(desc(invitation.createdAt))
    .limit(100)
}
