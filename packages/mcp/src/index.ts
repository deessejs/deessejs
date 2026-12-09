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
  listAdminDesignSystem: { name: "list_admin_design_system", role: "admin" },
  getAdminDesignSystemItem: {
    name: "get_admin_design_system_item",
    role: "admin",
  },
  createAdminDesignSystemDraft: {
    name: "create_admin_design_system_draft",
    role: "admin",
  },
  saveAdminDesignSystemDraft: {
    name: "save_admin_design_system_draft",
    role: "admin",
  },
  validateAdminDesignSystemDraft: {
    name: "validate_admin_design_system_draft",
    role: "admin",
  },
  reviewAdminDesignSystemDraft: {
    name: "review_admin_design_system_draft",
    role: "admin",
  },
  createAdminDesignSystemImageUpload: { name: "create_admin_design_system_image_upload", role: "admin" },
  completeAdminDesignSystemImageUpload: { name: "complete_admin_design_system_image_upload", role: "admin" },
  getAdminDesignSystemPreviewLink: { name: "get_admin_design_system_preview_link", role: "admin" },
  publishAdminDesignSystemDraft: {
    name: "publish_admin_design_system_draft",
    role: "admin",
  },
  rollbackAdminDesignSystem: {
    name: "rollback_admin_design_system",
    role: "admin",
  },
  unpublishAdminDesignSystem: {
    name: "unpublish_admin_design_system",
    role: "admin",
  },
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
  designSystem: {
    getInputSchema: z.ZodType
    createInputSchema: z.ZodType
    saveInputSchema: z.ZodType
    validateInputSchema: z.ZodType
    reviewInputSchema: z.ZodType
    imageUploadInputSchema: z.ZodType
    imageCompleteInputSchema: z.ZodType
    previewLinkInputSchema: z.ZodType
    publishInputSchema: z.ZodType
    rollbackInputSchema: z.ZodType
    unpublishInputSchema: z.ZodType
    list: () => Promise<unknown>
    get: (input: unknown) => Promise<unknown>
    create: (input: unknown) => Promise<unknown>
    save: (input: unknown) => Promise<unknown>
    validate: (input: unknown) => Promise<unknown>
    review: (input: unknown) => Promise<unknown>
    createImageUpload: (input: unknown) => Promise<unknown>
    completeImageUpload: (input: unknown) => Promise<unknown>
    previewLink: (input: unknown) => Promise<unknown>
    publish: (input: unknown) => Promise<unknown>
    rollback: (input: unknown) => Promise<unknown>
    unpublish: (input: unknown) => Promise<unknown>
  }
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

        const designSystem = admin.designSystem
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.listAdminDesignSystem.name,
          "List the global Components and Sections registry drafts and publication status.",
          z.object({}),
          () => designSystem.list()
        )
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.getAdminDesignSystemItem.name,
          "Read a design-system draft, its source, publication versions, and events.",
          designSystem.getInputSchema,
          (input) => designSystem.get(input)
        )
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.createAdminDesignSystemDraft.name,
          "Create a private design-system draft.",
          designSystem.createInputSchema,
          (input) => designSystem.create(input)
        )
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.saveAdminDesignSystemDraft.name,
          "Save a design-system draft using its expected revision.",
          designSystem.saveInputSchema,
          (input) => designSystem.save(input)
        )
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.validateAdminDesignSystemDraft.name,
          "Validate the current design-system draft revision before publication.",
          designSystem.validateInputSchema,
          (input) => designSystem.validate(input)
        )
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.reviewAdminDesignSystemDraft.name,
          "Record an approve or reject decision for one validated draft revision and digest.",
          designSystem.reviewInputSchema,
          (input) => designSystem.review(input)
        )
        registerAdminResult(PRODUCT_MCP_ADMIN_TOOL_POLICIES.createAdminDesignSystemImageUpload.name, "Create a private static preview image upload URL for a design-system draft.", designSystem.imageUploadInputSchema, (input) => designSystem.createImageUpload(input))
        registerAdminResult(PRODUCT_MCP_ADMIN_TOOL_POLICIES.completeAdminDesignSystemImageUpload.name, "Validate, normalize, and attach an uploaded static preview image to its design-system item.", designSystem.imageCompleteInputSchema, (input) => designSystem.completeImageUpload(input))
        registerAdminResult(PRODUCT_MCP_ADMIN_TOOL_POLICIES.getAdminDesignSystemPreviewLink.name, "Get a short-lived private preview link for the exact saved draft revision.", designSystem.previewLinkInputSchema, (input) => designSystem.previewLink(input))
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.publishAdminDesignSystemDraft.name,
          "Publish the exact reviewed design-system draft revision and digest.",
          designSystem.publishInputSchema,
          (input) => designSystem.publish(input)
        )
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.rollbackAdminDesignSystem.name,
          "Roll back the public pointer to an immutable design-system version.",
          designSystem.rollbackInputSchema,
          (input) => designSystem.rollback(input)
        )
        registerAdminResult(
          PRODUCT_MCP_ADMIN_TOOL_POLICIES.unpublishAdminDesignSystem.name,
          "Unpublish a design-system item with a required reason.",
          designSystem.unpublishInputSchema,
          (input) => designSystem.unpublish(input)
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
