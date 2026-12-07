"use client"

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { client } from "@/lib/client"

const featureFlagKey = ["admin", "feature-flag", "managed-databases"] as const

export function useManagedDatabasesFlag() {
  return useQuery(managedDatabasesFlagQueryOptions())
}

function managedDatabasesFlagQueryOptions() {
  return queryOptions({
    queryKey: featureFlagKey,
    queryFn: () => client.rpc.featureFlags.state(),
  })
}

export function useUpdateManagedDatabasesFlag() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (enabled: boolean) => client.rpc.featureFlags.update({ enabled }),
    onSuccess: async (state) => {
      queryClient.setQueryData(featureFlagKey, state)
      await queryClient.invalidateQueries({ queryKey: featureFlagKey })
    },
  })
}

export function useManagedDatabasesPilotPreview(projectId: string) {
  return useQuery(queryOptions({
    queryKey: ["managed-databases-pilot", projectId],
    queryFn: () => client.rpc.featureFlags.pilotPreview({ projectId }),
    retry: false,
  }))
}
