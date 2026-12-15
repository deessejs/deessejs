import { createMcpProtectedRequestHandler } from "@better-auth/mcp"
import { call } from "@orpc/server"
import {
  createDpopReplayStore,
  createInsufficientScopeError,
} from "better-auth/oauth2"
import { HTTPException } from "hono/http-exception"
import { deesse } from "@workspace/deesse"
import { isCurrentGlobalAdmin as isCurrentGlobalAdminUser } from "@workspace/core/admin"
import type { CoreClient } from "@workspace/core/client"
import {
  createProductMcpHandler,
  PRODUCT_MCP_ADMIN_TOOL_POLICIES,
  PRODUCT_MCP_TOOL_POLICIES,
} from "@workspace/mcp"
import { serverEnv } from "@workspace/env/server"
import type { Hono } from "hono"
import { API_BASE_PATH } from "../../constants/base-path.js"
import { appRouter } from "../../orpc/index.js"
import {
  createTemplateInput,
  updateTemplateInput,
} from "../../orpc/routes/admin/templates.js"
import {
  approveTemplatePublicationInput,
  rejectTemplatePublicationInput,
} from "../../orpc/routes/admin/template-publications.js"
import type { ApiEnv } from "../env.js"

interface VerifiedMcpClaims {
  sub?: unknown
  scope?: unknown
}

interface McpIdentity {
  userId: string | null
  scopes: string[]
}

const createMcpContext = (core: CoreClient, mcpIdentity: McpIdentity) => ({
  headers: new Headers(),
  user: null,
  session: null,
  requestId: crypto.randomUUID(),
  mcpIdentity,
  core,
})

type JsonObject = Record<string, unknown>

const isJsonObject = (value: unknown): value is JsonObject =>
  typeof value === "object" && value !== null && !Array.isArray(value)

function mapVerifiedMcpClaimsToIdentity(
  claims: VerifiedMcpClaims
): McpIdentity {
  const subject = claims.sub
  const scopeClaim = claims.scope
  let userId: string | null = null
  let scopes: string[] = []

  if (typeof subject === "string" && subject.length > 0) userId = subject
  if (typeof scopeClaim === "string") {
    scopes = scopeClaim.split(/\s+/).filter(Boolean)
  }

  return { userId, scopes }
}

async function readMcpPayload(request: Request): Promise<unknown> {
  try {
    return await request.clone().json()
  } catch {
    return undefined
  }
}

function getMcpMessages(payload: unknown): unknown[] {
  return Array.isArray(payload) ? payload : [payload]
}

function hasAdminToolRequest(payload: unknown): boolean {
  return getMcpMessages(payload).some((message) => {
    if (!isJsonObject(message)) return false
    if (message.method === "tools/list") return true
    if (message.method !== "tools/call") return false
    const params = message.params
    if (!isJsonObject(params)) return false

    return Object.values(PRODUCT_MCP_ADMIN_TOOL_POLICIES).some(
      (policy) => policy.name === params.name
    )
  })
}

async function assertMcpToolAuthorization(
  payload: unknown,
  identity: McpIdentity,
  isGlobalAdmin: boolean
): Promise<void> {
  const messages = Array.isArray(payload) ? payload : [payload]
  for (const message of messages) {
    if (!isJsonObject(message) || message.method !== "tools/call") continue

    const params = message.params
    if (!isJsonObject(params) || typeof params.name !== "string") {
      throw new HTTPException(403, {
        message: "MCP tool call has no registered authorization policy.",
      })
    }

    const toolPolicy = Object.values(PRODUCT_MCP_TOOL_POLICIES).find(
      (policy) => policy.name === params.name
    )
    if (toolPolicy) {
      if (!identity.scopes.includes(toolPolicy.scope)) {
        throw createInsufficientScopeError([toolPolicy.scope])
      }
      continue
    }

    const adminToolPolicy = Object.values(PRODUCT_MCP_ADMIN_TOOL_POLICIES).find(
      (policy) => policy.name === params.name
    )
    if (!adminToolPolicy || !isGlobalAdmin) {
      throw new HTTPException(403, {
        message: "MCP tool is not available to this caller.",
      })
    }
  }
}

const createHandler = (
  core: CoreClient,
  identity: { userId: string | null; scopes: string[] },
  includeAdminTools: boolean
) =>
  createProductMcpHandler(
    {
      listTemplates: () =>
        call(appRouter.templates.list, undefined, {
          context: {
            headers: new Headers(),
            user: null,
            session: null,
            requestId: crypto.randomUUID(),
            core,
          },
        }),
      listMyOrganizations: () =>
        call(appRouter.organization.listMine, undefined, {
          context: createMcpContext(core, identity),
        }),
      admin: {
        createTemplateInputSchema: createTemplateInput,
        updateTemplateInputSchema: updateTemplateInput,
        approvePublicationInputSchema: approveTemplatePublicationInput,
        rejectPublicationInputSchema: rejectTemplatePublicationInput,
        listTemplates: () =>
          call(appRouter.admin.templates.list, undefined, {
            context: createMcpContext(core, identity),
          }),
        createTemplate: (input) =>
          call(
            appRouter.admin.templates.create,
            createTemplateInput.parse(input),
            { context: createMcpContext(core, identity) }
          ),
        updateTemplate: (input) =>
          call(
            appRouter.admin.templates.update,
            updateTemplateInput.parse(input),
            { context: createMcpContext(core, identity) }
          ),
        listSubmissions: () =>
          call(appRouter.admin.templates.publications.list, undefined, {
            context: createMcpContext(core, identity),
          }),
        approveSubmission: (input) =>
          call(
            appRouter.admin.templates.publications.approve,
            approveTemplatePublicationInput.parse(input),
            { context: createMcpContext(core, identity) }
          ),
        rejectSubmission: (input) =>
          call(
            appRouter.admin.templates.publications.reject,
            rejectTemplatePublicationInput.parse(input),
            { context: createMcpContext(core, identity) }
          ),
      },
    },
    includeAdminTools
  )

async function isCurrentGlobalAdmin(userId: string | null): Promise<boolean> {
  return userId ? isCurrentGlobalAdminUser(userId) : false
}

export const mountMcpRoutes = (api: Hono<ApiEnv>, core: CoreClient): void => {
  const resource = serverEnv.MCP_RESOURCE_URL
  const issuer = deesse.issuer
  if (!issuer) throw new Error("MCP routes require a configured Deesse public origin")
  const resourceUrl = new URL(resource)
  const path = resourceUrl.pathname.slice(API_BASE_PATH.length)
  const metadataPrefix = "/.well-known/oauth-protected-resource"
  const protectedHandler = deesse.auth.$context.then((authContext) =>
    createMcpProtectedRequestHandler(
      {
        issuer,
        audience: resource,
        jwksUrl: `${issuer}/jwks`,
        jwtVerifyOptions: { typ: "at+jwt", requiredClaims: ["azp"] },
        challengeScopes: ["templates:read", "organizations:read"],
        dpop: { replayStore: createDpopReplayStore(authContext) },
      },
      async (request, accessTokenClaims) => {
        const identity = mapVerifiedMcpClaimsToIdentity(accessTokenClaims)
        const payload = await readMcpPayload(request)
        const isGlobalAdmin = hasAdminToolRequest(payload)
          ? await isCurrentGlobalAdmin(identity.userId)
          : false
        await assertMcpToolAuthorization(payload, identity, isGlobalAdmin)
        return createHandler(core, identity, isGlobalAdmin).fetch(request)
      }
    )
  )

  api.get(`${metadataPrefix}/*`, (c) => {
    if (
      c.req.path !== `${API_BASE_PATH}${metadataPrefix}${resourceUrl.pathname}`
    )
      return c.notFound()

    return c.json({
      resource,
      authorization_servers: [issuer],
      bearer_methods_supported: ["header"],
      scopes_supported: ["templates:read", "organizations:read"],
    })
  })

  api.post(path, async (c) => (await protectedHandler)(c.req.raw))
}
