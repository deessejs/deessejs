"use client"

import { queryOptions, useQuery } from "@tanstack/react-query"
import { client } from "@/lib/client"

const signupKeys = {
  all: ["admin", "playbook-signups"] as const,
  list: (offset: number) => [...signupKeys.all, "list", offset] as const,
}

function listQueryOptions(offset: number) {
  return queryOptions({
    queryKey: signupKeys.list(offset),
    queryFn: () => client.rpc.admin.playbookSignups.list({ limit: 25, offset }),
  })
}

export function usePlaybookSignups(offset: number) {
  return useQuery(listQueryOptions(offset))
}
