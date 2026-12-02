import { McpServer, createMcpHandler } from "@modelcontextprotocol/server"
import type {
  MyOrganizationsListResponseV1,
  TemplatesListResponseV1,
} from "@workspace/contracts/v1"
import { z } from "zod"

export const PRODUCT_MCP_TOOL_POLICIES = {
  listTemplates: { name: "list_templates", scope: "templates:read" },
  listMyOrganizations: {
    name: "list_my_organizations",
    scope: "organizations:read",
  },
} as const

export const PRODUCT_MCP_ADMIN_TOOL_POLICIES = {
  listAdminTemplates: { name: "list_admin_templates", role: "admin" },
  createAdminTemplate: { name: "create_admin_template", role: "admin" },
  updateAdminTemplate: { name: "update_admin_template", role: "admin" },
  listAdminTemplateSubmissions: {
    name: "list_admin_template_submissions",
    role: "admin",
  },
  approveAdminTemplateSubmission: {
    name: "approve_admin_template_submission",
    role: "admin",
  },
  rejectAdminTemplateSubmission: {
    name: "reject_admin_template_submission",
    role: "admin",
  },
} as const

export interface ProductMcpAdminOperations {
  createTemplateInputSchema: z.ZodType
  updateTemplateInputSchema: z.ZodType
  approvePublicationInputSchema: z.ZodType
  rejectPublicationInputSchema: z.ZodType
  listTemplates: () => Promise<unknown>
  createTemplate: (input: unknown) => Promise<unknown>
  updateTemplate: (input: unknown) => Promise<unknown>
  listSubmissions: () => Promise<unknown>
  approveSubmission: (input: unknown) => Promise<unknown>
  rejectSubmission: (input: unknown) => Promise<unknown>
}

export interface ProductMcpOperations {
  listTemplates: () => Promise<TemplatesListResponseV1>
  listMyOrganizations: () => Promise<MyOrganizationsListResponseV1>
  admin?: ProductMcpAdminOperations
}

export const createProductMcpHandler = (
  operations: ProductMcpOperations,
  includeAdminTools: boolean
) =>
  createMcpHandler(
    () => {
      const server = new McpServer({ name: "DeesseJS", version: "1.0.0" })
      server.registerTool(
        PRODUCT_MCP_TOOL_POLICIES.listTemplates.name,
        {
          description: "List public DeesseJS product templates.",
          inputSchema: z.object({}),
        },
        async () => ({
          content: [
            {
              type: "text",
              text: JSON.stringify(await operations.listTemplates()),
            },
          ],
        })
      )
      server.registerTool(
        PRODUCT_MCP_TOOL_POLICIES.listMyOrganizations.name,
        {
          description:
            "List the organizations you belong to and your current role in each.",
          inputSchema: z.object({}),
        },
        async () => ({
          content: [
            {
              type: "text",
              text: JSON.stringify(await operations.listMyOrganizations()),
            },
          ],
        })
      )

      if (includeAdminTools && operations.admin) {
        const admin = operations.admin
        const registerAdminResult = (
          name: string,
          description: string,
          inputSchema: z.ZodType,
          operation: (input: unknown) => Promise<unknown>
        ) =>
          server.registerTool(
            name,
            { description, inputSchema },
            async (input) => ({
              content: [
                { type: "text", text: JSON.stringify(await operation(input)) },
              ],
            })
          )

        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.listAdminTemplates.name,
          "List DeesseJS platform templates.",
          z.object({}),
          () => admin.listTemplates()
        )
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.createAdminTemplate.name,
          "Add a template to the DeesseJS platform catalog.",
          admin.createTemplateInputSchema,
          (input) => admin.createTemplate(input)
        )
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.updateAdminTemplate.name,
          "Update a template in the DeesseJS platform catalog.",
          admin.updateTemplateInputSchema,
          (input) => admin.updateTemplate(input)
        )
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.listAdminTemplateSubmissions.name,
          "List pending community template publication submissions.",
          z.object({}),
          () => admin.listSubmissions()
        )
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.approveAdminTemplateSubmission.name,
          "Approve a pending community template publication submission.",
          admin.approvePublicationInputSchema,
          (input) => admin.approveSubmission(input)
        )
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.rejectAdminTemplateSubmission.name,
          "Reject a pending community template publication submission.",
          admin.rejectPublicationInputSchema,
          (input) => admin.rejectSubmission(input)
        )
      }

      return server
    },
    { legacy: "reject" }
  )
