# `@workspace/mcp`

Internal construction of the DeesseJS product Model Context Protocol server.

The API owns transport mounting, resource OAuth verification, and the implementations of product operations. It injects those operations into this package, which owns MCP server construction and tool registration. This keeps the MCP capability layer independent of API internals and database access.

The public server exposes `list_templates` and `list_my_organizations`. The latter requires the `organizations:read` OAuth permission.

When the verified OAuth subject is currently a global administrator, the API also registers global design-system administration tools: list and get entries, create and save drafts, upload and privately preview raster images, validate and review an exact draft revision and digest, publish, roll back to an immutable version, and unpublish with a reason. The API checks the live global-admin role for tool discovery and each call. Draft source and preview links are available only through these admin tools. TSX remains inert source text.
