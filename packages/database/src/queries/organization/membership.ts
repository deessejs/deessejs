import { and, eq } from "drizzle-orm"

import { db } from "../../client.js"

import { member, organization } from "../../schema/index.js"

export type OrganizationForMemberRow = {
  id: string
  slug: string
  name: string
  logo: string | null
  role: string
}

export async function findOrganizationMemberRole(
  userId: string,
  organizationId: string,
): Promise<string | null> {
  const rows = await db
    .select({ role: member.role })
    .from(member)
    .where(and(eq(member.userId, userId), eq(member.organizationId, organizationId)))
    .limit(1)
  return rows[0]?.role ?? null
}

const membershipSelection = {
  id: organization.id,
  slug: organization.slug,
  name: organization.name,
  logo: organization.logo,
  role: member.role,
}

export async function findOrganizationForMember(
  userId: string,
  slug: string
): Promise<OrganizationForMemberRow | null> {
  const rows = await db
    .select(membershipSelection)
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(and(eq(member.userId, userId), eq(organization.slug, slug)))
    .limit(1)
  return rows[0] ?? null
}

export async function findOrganizationForMemberById(
  userId: string,
  organizationId: string
): Promise<OrganizationForMemberRow | null> {
  const rows = await db
    .select(membershipSelection)
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(
      and(
        eq(member.userId, userId),
        eq(member.organizationId, organizationId)
      )
    )
    .limit(1)
  return rows[0] ?? null
}

export async function findOrganizationsForMember(
  userId: string
): Promise<OrganizationForMemberRow[]> {
  return db
    .select(membershipSelection)
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(eq(member.userId, userId))
    .orderBy(organization.name, organization.id)
}
