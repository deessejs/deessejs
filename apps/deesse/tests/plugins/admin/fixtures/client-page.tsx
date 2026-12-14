"use client"

import type { AdminPageComponentProps } from "../../../src/plugins/admin/index.js"

export function ClientPage(props: AdminPageComponentProps) {
  return <p data-props={Object.keys(props).sort().join(",")}>{props.params.registryItemId}</p>
}
