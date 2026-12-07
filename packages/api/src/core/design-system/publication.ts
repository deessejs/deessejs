import { and, eq, isNotNull, sql } from "drizzle-orm"
import {
  DesignSystemRegistryItemV1,
  type DesignSystemRegistryItemV1 as RegistryItem,
} from "@workspace/contracts/v1"
import { db, designSystemItems, designSystemVersions } from "@workspace/database"

export type PublishedRegistryItem = RegistryItem

export async function listPublishedRegistryItems(): Promise<PublishedRegistryItem[]> {
  const rows = await db
    .select({ registryItem: designSystemVersions.registryItem })
    .from(designSystemItems)
    .innerJoin(designSystemVersions, and(
      eq(designSystemVersions.itemId, designSystemItems.id),
      sql`${designSystemVersions.version} = ${designSystemItems.currentVersion}`
    ))
    .where(isNotNull(designSystemItems.currentVersion))
    .orderBy(designSystemItems.kind, designSystemItems.slug)
  return rows.map(({ registryItem }) => DesignSystemRegistryItemV1.parse(JSON.parse(registryItem)))
}

export async function getPublishedRegistryItem(input: {
  kind: "component" | "section"
  slug: string
  version?: number
}): Promise<PublishedRegistryItem | null> {
  const filters = input.version === undefined
    ? and(
        eq(designSystemItems.kind, input.kind),
        eq(designSystemItems.slug, input.slug),
        isNotNull(designSystemItems.currentVersion),
        sql`${designSystemVersions.version} = ${designSystemItems.currentVersion}`,
      )
    : and(
        eq(designSystemItems.kind, input.kind),
        eq(designSystemItems.slug, input.slug),
        eq(designSystemVersions.version, input.version),
      )
  const [row] = await db
    .select({ registryItem: designSystemVersions.registryItem })
    .from(designSystemItems)
    .innerJoin(designSystemVersions, eq(designSystemVersions.itemId, designSystemItems.id))
    .where(filters)
    .limit(1)
  return row ? DesignSystemRegistryItemV1.parse(JSON.parse(row.registryItem)) : null
}
