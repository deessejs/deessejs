import { admin, type AdminPluginRegistration } from "deesse/plugins/admin"
import { blogPlugin } from "deesse/plugins/blog"
import { blogAdminPages } from "deesse/plugins/blog/admin"

export const plugins: readonly [ReturnType<typeof blogPlugin>, AdminPluginRegistration] = [blogPlugin(), admin({ pages: [...blogAdminPages] })] as const
