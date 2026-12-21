"use client"

import { toast } from "sonner"
import { DeviceForm } from "@/components/auth/device-form"
import { useDeviceClaim } from "@/hooks/use-device-flow"

export function DeviceFormClient({ userCode }: { userCode: string | null }) {
  const claim = useDeviceClaim(userCode)
  return (
    <DeviceForm
      userCode={userCode}
      status={claim.status}
      isLoading={claim.isLoading}
      isError={claim.isError}
      errorMessage={claim.error?.message ?? ""}
      approving={claim.approve.isPending}
      denying={claim.deny.isPending}
      onApprove={() =>
        claim.approve.mutate(undefined, {
          onSuccess: () =>
            toast.success(
              "Device approved. You can close this tab and return to your terminal."
            ),
          onError: (error: Error) => toast.error(error.message),
        })
      }
      onDeny={() =>
        claim.deny.mutate(undefined, {
          onSuccess: () => toast.success("Device request denied."),
          onError: (error: Error) => toast.error(error.message),
        })
      }
    />
  )
}
