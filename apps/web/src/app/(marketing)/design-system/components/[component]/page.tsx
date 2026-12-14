import { notFound } from "next/navigation"

import {
  COMPONENT_PAGES,
  getReferenceMetadata,
  type ComponentSlug,
  type ReferencePageId,
} from "@/components/design-system/data"
import { ReferenceScreen } from "@/app/(marketing)/design-system/reference-screen"

export const dynamicParams = false

export function generateStaticParams() {
  return COMPONENT_PAGES.map(([component]) => ({ component }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ component: string }>
}) {
  const { component } = await params
  const page = COMPONENT_PAGES.find(([slug]) => slug === component)
  return page
    ? getReferenceMetadata(`components.${component}` as ReferencePageId)
    : undefined
}

export default async function Page({
  params,
}: {
  params: Promise<{ component: string }>
}) {
  const { component } = await params
  if (!COMPONENT_PAGES.some(([slug]) => slug === component)) notFound()
  return (
    <ReferenceScreen
      id={`components.${component}` as `components.${ComponentSlug}`}
    />
  )
}
