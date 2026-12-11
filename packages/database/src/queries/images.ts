import { and, eq, isNull } from "drizzle-orm"

import { alias } from "drizzle-orm/pg-core"

import { db } from "../client.js"

import { member, user } from "../schema/auth.js"

import { organizationAvatars, storageObjects, userAvatars } from "../schema/avatars.js"

import { templatePublications } from "../schema/template-publications.js"

import { templateRepositorySnapshots } from "../schema/templates.js"

import { templates } from "../schema/templates.js"

export async function findPersonalAvatarImage(input: {
  objectId: string
  viewerId: string
}) {
  const [row] = await db
    .select({ userId: userAvatars.userId, objectKey: storageObjects.objectKey })
    .from(userAvatars)
    .innerJoin(storageObjects, eq(storageObjects.id, userAvatars.objectId))
    .where(and(eq(userAvatars.objectId, input.objectId), eq(storageObjects.state, "ready")))
    .limit(1)
  return row ?? null
}

export async function isSharedAvatarImage(input: {
  objectId: string
  viewerId: string
}) {
  const owner = alias(member, "avatar_owner_membership")
  const [row] = await db
    .select({ id: member.id })
    .from(member)
    .innerJoin(owner, eq(member.organizationId, owner.organizationId))
    .innerJoin(userAvatars, eq(userAvatars.userId, owner.userId))
    .where(and(eq(member.userId, input.viewerId), eq(userAvatars.objectId, input.objectId)))
    .limit(1)
  return row !== undefined
}

export async function findOrganizationAvatarImage(input: {
  objectId: string
  viewerId: string
}) {
  const [row] = await db
    .select({ objectKey: storageObjects.objectKey })
    .from(organizationAvatars)
    .innerJoin(storageObjects, eq(storageObjects.id, organizationAvatars.objectId))
    .innerJoin(member, eq(member.organizationId, organizationAvatars.organizationId))
    .where(and(
      eq(organizationAvatars.objectId, input.objectId),
      eq(storageObjects.state, "ready"),
      eq(member.userId, input.viewerId)
    ))
    .limit(1)
  return row ?? null
}

export async function findOfficialTemplateImage(objectId: string) {
  const [row] = await db
    .select({ objectKey: storageObjects.objectKey })
    .from(templates)
    .innerJoin(storageObjects, eq(storageObjects.id, templates.imageObjectId))
    .where(and(
      eq(templates.imageObjectId, objectId),
      eq(templates.ownerType, "platform"),
      isNull(templates.archivedAt),
      eq(storageObjects.state, "ready")
    ))
    .limit(1)
  return row ?? null
}

export async function findRepositoryPreviewImage(objectId: string) {
  const [row] = await db
    .select({ objectKey: storageObjects.objectKey })
    .from(templateRepositorySnapshots)
    .innerJoin(templates, eq(templates.id, templateRepositorySnapshots.templateId))
    .innerJoin(storageObjects, eq(storageObjects.id, templateRepositorySnapshots.previewImageObjectId))
    .where(and(
      eq(templateRepositorySnapshots.previewImageObjectId, objectId),
      eq(templates.ownerType, "platform"),
      isNull(templates.archivedAt),
      eq(storageObjects.state, "ready")
    ))
    .limit(1)
  return row ?? null
}

export async function findPublishedTemplatePreviewImage(objectId: string) {
  const [row] = await db
    .select({ objectKey: storageObjects.objectKey })
    .from(templatePublications)
    .innerJoin(storageObjects, eq(storageObjects.id, templatePublications.previewImageObjectId))
    .where(and(
      eq(templatePublications.previewImageObjectId, objectId),
      eq(templatePublications.publicationState, "current"),
      eq(templatePublications.reviewStatus, "approved"),
      eq(storageObjects.state, "ready")
    ))
    .limit(1)
  return row ?? null
}

export async function findPublishedTemplateImage(objectId: string) {
  const [row] = await db
    .select({ objectKey: storageObjects.objectKey })
    .from(templatePublications)
    .innerJoin(storageObjects, eq(storageObjects.id, templatePublications.imageObjectId))
    .where(and(
      eq(templatePublications.imageObjectId, objectId),
      eq(templatePublications.publicationState, "current"),
      eq(templatePublications.reviewStatus, "approved"),
      eq(storageObjects.state, "ready")
    ))
    .limit(1)
  return row ?? null
}

export async function findPendingTemplatePreview(input: {
  objectId: string
  viewerId: string
}) {
  const [row] = await db
    .select({ objectKey: storageObjects.objectKey, viewerRole: user.role })
    .from(templatePublications)
    .innerJoin(storageObjects, eq(storageObjects.id, templatePublications.previewImageObjectId))
    .innerJoin(user, eq(user.id, input.viewerId))
    .where(and(
      eq(templatePublications.previewImageObjectId, input.objectId),
      eq(templatePublications.reviewStatus, "pending"),
      eq(storageObjects.state, "ready")
    ))
    .limit(1)
  return row ?? null
}

export async function findPendingTemplateImage(input: {
  objectId: string
  viewerId: string
}) {
  const [row] = await db
    .select({ objectKey: storageObjects.objectKey, viewerRole: user.role })
    .from(templatePublications)
    .innerJoin(storageObjects, eq(storageObjects.id, templatePublications.imageObjectId))
    .innerJoin(user, eq(user.id, input.viewerId))
    .where(and(
      eq(templatePublications.imageObjectId, input.objectId),
      eq(templatePublications.reviewStatus, "pending"),
      eq(storageObjects.state, "ready")
    ))
    .limit(1)
  return row ?? null
}

export async function findOrganizationTemplateImage(input: {
  objectId: string
  viewerId: string
}) {
  const [row] = await db
    .select({ objectKey: storageObjects.objectKey })
    .from(templates)
    .innerJoin(storageObjects, eq(storageObjects.id, templates.imageObjectId))
    .innerJoin(member, eq(member.organizationId, templates.organizationId))
    .where(and(
      eq(templates.imageObjectId, input.objectId),
      eq(templates.ownerType, "organization"),
      isNull(templates.archivedAt),
      eq(member.userId, input.viewerId),
      eq(storageObjects.state, "ready")
    ))
    .limit(1)
  return row ?? null
}
