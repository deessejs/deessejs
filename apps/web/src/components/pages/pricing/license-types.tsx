import { LICENSE_TYPES } from "@/lib/pricing"

import { LicenseCell } from "@/components/pages/pricing/license-cell"

/**
 * License types — 3-card shared-border grid (Community / Pro /
 * Enterprise). Renders the three pricing page offers from
 * `LICENSE_TYPES` in declaration order.
 */
export function LicenseTypes({ proHref }: { proHref: string }) {
  return (
    <div className="grid grid-cols-1 border-b border-border md:grid-cols-3 md:divide-y-0">
      {LICENSE_TYPES.map((license, index, arr) => (
        <LicenseCell
          key={license.id}
          license={license}
          hrefOverride={license.id === "pro" ? proHref : undefined}
          isLast={index === arr.length - 1}
        />
      ))}
    </div>
  )
}
