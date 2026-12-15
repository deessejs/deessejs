import { useQuery } from "@tanstack/react-query"

export function useItems() {
  return (
    useQuery({ queryKey: ["items"], queryFn: async () => [] as string[] })
      .data ?? []
  )
}
