# `@workspace/mcp`

Internal construction of the DeesseJS product Model Context Protocol server.

The API owns transport mounting, resource OAuth verification, and the implementations of product operations. It injects those operations into this package, which owns MCP server construction and tool registration. This keeps the MCP capability layer independent of API internals and database access.

The server exposes `list_templates` and `list_my_organizations`. The latter requires the `organizations:read` OAuth permission. It registers the platform template tools only when the API confirms that the verified OAuth subject currently has the global `admin` role. The API checks that role again before each admin call and runs the existing admin procedures without creating a Better Auth session.
