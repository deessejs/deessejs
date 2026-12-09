import { and, arrayOverlaps, desc, eq } from "drizzle-orm"

import { db } from "../../client.js"

import { projectInquiries } from "../../schema/project-inquiries.js"

const inquirySelection = {
  id: projectInquiries.id,
  status: projectInquiries.status,
  fullName: projectInquiries.fullName,
  workEmail: projectInquiries.workEmail,
  projectTypes: projectInquiries.projectTypes,
  message: projectInquiries.message,
  companyName: projectInquiries.companyName,
  companySize: projectInquiries.companySize,
  companyWebsite: projectInquiries.companyWebsite,
  statusUpdatedAt: projectInquiries.statusUpdatedAt,
  statusUpdatedBy: projectInquiries.statusUpdatedBy,
  createdAt: projectInquiries.createdAt,
  updatedAt: projectInquiries.updatedAt,
}

export type NewProjectInquiry = typeof projectInquiries.$inferInsert

export type ProjectInquiryStatus = typeof projectInquiries.$inferSelect.status

export type ProjectInquiryProjectType = (typeof projectInquiries.$inferSelect.projectTypes)[number]

export type ProjectInquiryRecord = {
  id: string
  status: ProjectInquiryStatus
  fullName: string
  workEmail: string
  projectTypes: ProjectInquiryProjectType[]
  message: string
  companyName: string | null
  companySize: string | null
  companyWebsite: string | null
  statusUpdatedAt: Date
  statusUpdatedBy: string | null
  createdAt: Date
  updatedAt: Date
}

export async function insertProjectInquiry(
  values: NewProjectInquiry
): Promise<{ id: string } | undefined> {
  return db.transaction(async (tx) => {
    const [inquiry] = await tx
      .insert(projectInquiries)
      .values(values)
      .onConflictDoNothing({ target: projectInquiries.idempotencyKey })
      .returning({ id: projectInquiries.id })
    return inquiry
  })
}

export async function findProjectInquiryByIdempotencyKey(
  idempotencyKey: string
): Promise<{ id: string; requestFingerprint: string } | undefined> {
  const [existing] = await db
    .select({
      id: projectInquiries.id,
      requestFingerprint: projectInquiries.requestFingerprint,
    })
    .from(projectInquiries)
    .where(eq(projectInquiries.idempotencyKey, idempotencyKey))
    .limit(1)
  return existing
}

export async function listProjectInquiries(input: {
  projectType?: ProjectInquiryProjectType | undefined
  status?: ProjectInquiryStatus | undefined
  limit: number
  offset: number
}): Promise<ProjectInquiryRecord[]> {
  const filters = []
  if (input.projectType) {
    filters.push(arrayOverlaps(projectInquiries.projectTypes, [input.projectType]))
  }
  if (input.status) filters.push(eq(projectInquiries.status, input.status))
  return db
    .select(inquirySelection)
    .from(projectInquiries)
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(projectInquiries.createdAt), desc(projectInquiries.id))
    .limit(input.limit + 1)
    .offset(input.offset)
}

export async function findProjectInquiryById(id: string): Promise<ProjectInquiryRecord | undefined> {
  const [row] = await db
    .select(inquirySelection)
    .from(projectInquiries)
    .where(eq(projectInquiries.id, id))
    .limit(1)
  return row
}

export async function updateProjectInquiryStatus(input: {
  id: string
  status: ProjectInquiryStatus
  statusUpdatedAt: Date
  statusUpdatedBy: string
}): Promise<{ id: string; status: ProjectInquiryStatus } | undefined> {
  const [row] = await db
    .update(projectInquiries)
    .set({
      status: input.status,
      statusUpdatedAt: input.statusUpdatedAt,
      statusUpdatedBy: input.statusUpdatedBy,
    })
    .where(eq(projectInquiries.id, input.id))
    .returning({ id: projectInquiries.id, status: projectInquiries.status })
  return row
}
