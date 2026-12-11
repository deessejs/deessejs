import {
  AvatarCompleteRequestV1,
  AvatarCompleteResponseV1,
  AvatarImageV1,
  AvatarRemoveResponseV1,
  AvatarUploadRequestV1,
  AvatarUploadResponseV1,
} from "@workspace/contracts/v1"
import { is } from "@deessejs/errors"
import { hasManagingRole } from "@workspace/auth/organization/roles"
import { getAvatarStorage } from "@workspace/core/avatars/storage"
import {
  AvatarAccessDeniedError,
  AvatarImageInvalidError,
  AvatarUploadNotFoundError,
} from "@workspace/core/errors"
import { API_BASE_PATH } from "../../constants/base-path.js"
import { base } from "../base.js"
import { authGuard } from "../middleware/auth-middleware.js"
import { z } from "zod"

const avatarImageUrl = (objectId: string) =>
  `${API_BASE_PATH}/images/${objectId}`

const toAvatarResponse = (avatar: { objectId: string | null }) => ({
  imageUrl:
    avatar.objectId === null ? null : avatarImageUrl(avatar.objectId),
})

const avatarErrors = {
  AVATAR_ACCESS_DENIED: { status: 403, message: "Avatar access denied." },
  AVATAR_UPLOAD_INVALID: { status: 400, message: "Avatar image is invalid." },
  AVATAR_UPLOAD_NOT_FOUND: {
    status: 404,
    message: "Avatar upload was not found.",
  },
}

const uploadInput = AvatarUploadRequestV1
const uploadOutput = AvatarUploadResponseV1
const avatarOutput = AvatarImageV1

const rethrowAvatarError = (
  error: unknown,
  errors: {
    AVATAR_UPLOAD_INVALID: () => Error
    AVATAR_UPLOAD_NOT_FOUND: () => Error
    AVATAR_ACCESS_DENIED: () => Error
  }
): never => {
  if (is(error, AvatarImageInvalidError)) throw errors.AVATAR_UPLOAD_INVALID()
  if (is(error, AvatarUploadNotFoundError)) {
    throw errors.AVATAR_UPLOAD_NOT_FOUND()
  }
  if (is(error, AvatarAccessDeniedError)) throw errors.AVATAR_ACCESS_DENIED()
  throw error
}

const get = base
  .errors(avatarErrors)
  .use(authGuard)
  .output(avatarOutput)
  .handler(async ({ context }) =>
    toAvatarResponse(await context.core.avatars.getUserAvatar(context.user.id))
  )

const createUpload = base
  .input(uploadInput)
  .errors(avatarErrors)
  .use(authGuard)
  .output(uploadOutput)
  .handler(async ({ context, input, errors }) => {
    try {
      return await context.core.avatars.createAvatarUpload(
        { kind: "user", userId: context.user.id },
        input.contentType,
        input.byteSize,
        getAvatarStorage
      )
    } catch (error) {
      return rethrowAvatarError(error, errors)
    }
  })

const complete = base
  .input(AvatarCompleteRequestV1)
  .errors(avatarErrors)
  .use(authGuard)
  .output(AvatarCompleteResponseV1)
  .handler(async ({ context, input, errors }) => {
    try {
      const avatar = await context.core.avatars.completeAvatarUpload(
        { kind: "user", userId: context.user.id },
        input.uploadId,
        getAvatarStorage
      )
      return { imageUrl: avatarImageUrl(avatar.objectId) }
    } catch (error) {
      return rethrowAvatarError(error, errors)
    }
  })

const remove = base
  .errors(avatarErrors)
  .use(authGuard)
  .output(AvatarRemoveResponseV1)
.handler(({ context }) =>
  context.core.avatars.removeUserAvatar(context.user.id)
)

const organizationGet = base
  .input(z.object({ slug: z.string().min(1) }))
  .errors(avatarErrors)
  .use(authGuard)
  .output(avatarOutput)
  .handler(async ({ context, input, errors }) => {
    const organization = await context.core.organization.findForMember({
      userId: context.user.id,
      slug: input.slug,
    })
    if (!organization) throw errors.AVATAR_ACCESS_DENIED()
    return toAvatarResponse(
      await context.core.avatars.getOrganizationAvatar(organization.id)
    )
  })

const organizationCreateUpload = base
  .input(z.object({ slug: z.string().min(1), ...uploadInput.shape }))
  .errors(avatarErrors)
  .use(authGuard)
  .output(uploadOutput)
  .handler(async ({ context, input, errors }) => {
    const organization = await context.core.organization.findForMember({
      userId: context.user.id,
      slug: input.slug,
    })
    if (!organization || !hasManagingRole(organization.role)) {
      throw errors.AVATAR_ACCESS_DENIED()
    }
    try {
      return await context.core.avatars.createAvatarUpload(
        {
          kind: "organization",
          organizationId: organization.id,
          userId: context.user.id,
        },
        input.contentType,
        input.byteSize,
        getAvatarStorage
      )
    } catch (error) {
      return rethrowAvatarError(error, errors)
    }
  })

const organizationComplete = base
  .input(
    z.object({ slug: z.string().min(1), ...AvatarCompleteRequestV1.shape })
  )
  .errors(avatarErrors)
  .use(authGuard)
  .output(AvatarCompleteResponseV1)
  .handler(async ({ context, input, errors }) => {
    const organization = await context.core.organization.findForMember({
      userId: context.user.id,
      slug: input.slug,
    })
    if (!organization || !hasManagingRole(organization.role)) {
      throw errors.AVATAR_ACCESS_DENIED()
    }
    try {
      const avatar = await context.core.avatars.completeAvatarUpload(
        {
          kind: "organization",
          organizationId: organization.id,
          userId: context.user.id,
        },
        input.uploadId,
        getAvatarStorage
      )
      return { imageUrl: avatarImageUrl(avatar.objectId) }
    } catch (error) {
      return rethrowAvatarError(error, errors)
    }
  })

const organizationRemove = base
  .input(z.object({ slug: z.string().min(1) }))
  .errors(avatarErrors)
  .use(authGuard)
  .output(AvatarRemoveResponseV1)
  .handler(async ({ context, input, errors }) => {
    const organization = await context.core.organization.findForMember({
      userId: context.user.id,
      slug: input.slug,
    })
    if (!organization || !hasManagingRole(organization.role)) {
      throw errors.AVATAR_ACCESS_DENIED()
    }
    return context.core.avatars.removeOrganizationAvatar(organization.id)
  })

export const profileAvatarRouter = { get, createUpload, complete, remove }
export const organizationAvatarRouter = {
  get: organizationGet,
  createUpload: organizationCreateUpload,
  complete: organizationComplete,
  remove: organizationRemove,
}
