// Public surface of the orpc layer. Importers should use this file
// rather than reaching into sub-dirs. The oRPC builder, types, and
// guards are the public contract; the routes are internal.
export { base } from "@/orpc/base.js"
export type { BaseContext } from "@/orpc/base-context.js"
export { authGuard } from "@/orpc/middleware/auth-middleware.js"
export { adminProcedure } from "@/orpc/middleware/admin-middleware.js"
export { appRouter, type AppRouter } from "@/orpc/routes/app-router.js"
