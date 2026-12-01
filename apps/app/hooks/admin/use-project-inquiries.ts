"use client"

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { client } from "@/lib/client"

export type InquiryStatus =
  | "new"
  | "in_review"
  | "qualified"
  | "closed"
  | "spam"
export type InquiryProjectType =
  | "mobile_app"
  | "saas"
  | "api"
  | "package_sdk"
  | "mcp_integration"
  | "other"

export const INQUIRY_STATUSES: InquiryStatus[] = [
  "new",
  "in_review",
  "qualified",
  "closed",
  "spam",
]

export const INQUIRY_PROJECT_TYPES: InquiryProjectType[] = [
  "mobile_app",
  "saas",
  "api",
  "package_sdk",
  "mcp_integration",
  "other",
]

export type ProjectInquiry = Awaited<
  ReturnType<typeof client.rpc.admin.projectInquiries.getById>
>

const inquiryKeys = {
  all: ["admin", "project-inquiries"] as const,
  list: (
    status: InquiryStatus | "all",
    projectType: InquiryProjectType | "all",
    offset: number
  ) => [...inquiryKeys.all, "list", status, projectType, offset] as const,
  detail: (id: string) => [...inquiryKeys.all, "detail", id] as const,
}

function listQueryOptions(
  status: InquiryStatus | "all",
  projectType: InquiryProjectType | "all",
  offset: number
) {
  return queryOptions({
    queryKey: inquiryKeys.list(status, projectType, offset),
    queryFn: () =>
      client.rpc.admin.projectInquiries.list({
        status: status === "all" ? undefined : status,
        projectType: projectType === "all" ? undefined : projectType,
        limit: 25,
        offset,
      }),
  })
}

function detailQueryOptions(id: string | undefined) {
  return queryOptions({
    queryKey: id
      ? inquiryKeys.detail(id)
      : [...inquiryKeys.all, "detail", "none"],
    queryFn: () => {
      if (!id) throw new Error("An inquiry id is required")
      return client.rpc.admin.projectInquiries.getById({ id })
    },
    enabled: id !== undefined,
  })
}

export function useProjectInquiries(
  status: InquiryStatus | "all",
  projectType: InquiryProjectType | "all",
  offset: number
) {
  return useQuery(listQueryOptions(status, projectType, offset))
}

export function useProjectInquiry(id: string | undefined) {
  return useQuery(detailQueryOptions(id))
}

export function useUpdateProjectInquiryStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { id: string; status: InquiryStatus }) =>
      client.rpc.admin.projectInquiries.updateStatus(input),
    onSuccess: async (_result, input) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: inquiryKeys.all }),
        queryClient.invalidateQueries({
          queryKey: inquiryKeys.detail(input.id),
        }),
      ])
    },
  })
}
