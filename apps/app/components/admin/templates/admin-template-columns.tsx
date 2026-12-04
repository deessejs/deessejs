"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import type { RouterClient } from "@orpc/server"
import type { appRouter } from "@workspace/api/router"
import { Button } from "@workspace/ui/components/button"
import Image from "next/image"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  PlusIcon,
  SearchIcon,
  PencilIcon,
} from "lucide-react"
import { CreateTemplateDialog } from "./create-template-dialog"

type AdminClient = RouterClient<typeof appRouter>
export type AdminTemplate = Awaited<
  ReturnType<AdminClient["admin"]["templates"]["list"]>
>["templates"][number]

const fetchedAtFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
})
const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
  },
})
const column = createColumnHelper<typeof features, AdminTemplate>()
export const columns = column.columns([
  column.accessor("name", {
    id: "template",
    header: "Template",
    sortFn: "alphanumeric",
    cell: ({ row }) => (
      <>
        {row.original.canonicalUrl ? (
          <Link
            className="font-medium underline-offset-4 hover:underline"
            href={row.original.canonicalUrl}
            target="_blank"
            rel="noreferrer"
          >
            {row.original.name}
          </Link>
        ) : (
          <span className="font-medium">{row.original.name}</span>
        )}
        <div className="mt-1 truncate text-xs text-muted-foreground">
          {row.original.slug} ·{" "}
          {row.original.sourceType === "managed"
            ? "managed archive"
            : `${row.original.owner}/${row.original.repo}`}
        </div>
        {row.original.sourceType === "managed" ? (
          <div className="text-xs text-muted-foreground">
            {row.original.installable
              ? "Release ready to install"
              : "Not installable until the first release is published"}
          </div>
        ) : null}
      </>
    ),
  }),
  column.accessor("category", {
    header: "Category",
    sortFn: "alphanumeric",
    cell: ({ getValue }) => <span className="capitalize">{getValue()}</span>,
  }),
  column.accessor("labels", {
    header: "Labels",
    enableSorting: false,
    cell: ({ getValue }) => (
      <span className="text-muted-foreground">
        {getValue().length ? getValue().join(", ") : "-"}
      </span>
    ),
  }),
  column.accessor("access", {
    header: "Access",
    sortFn: "alphanumeric",
    cell: ({ getValue }) => <span className="capitalize">{getValue()}</span>,
  }),
  column.accessor((template) => template.stars ?? undefined, {
    id: "stars",
    header: "Stars",
    sortFn: "basic",
    sortUndefined: "last",
    cell: ({ getValue }) => (
      <span className="block text-right tabular-nums">
        {getValue()?.toLocaleString("en-US") ?? "-"}
      </span>
    ),
  }),
  column.accessor("fetchedAt", {
    header: "Last fetched",
    sortFn: "alphanumeric",
    cell: ({ getValue }) => {
      const fetchedAt = getValue()
      return fetchedAt ? (
        <time
          className="whitespace-nowrap text-muted-foreground"
          dateTime={fetchedAt}
        >
          {fetchedAtFormatter.format(new Date(fetchedAt))}
        </time>
      ) : (
        <span className="text-muted-foreground">Not fetched</span>
      )
    },
  }),
  column.display({
    id: "presentation",
    header: "Presentation image",
    cell: ({ row }) => {
      const imageUrl = row.original.previewImageUrl ?? row.original.imageUrl
      return (
        <div className="flex min-w-56 items-center gap-3">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={`${row.original.name} presentation image`}
              width={64}
              height={64}
              unoptimized
              className="size-16 rounded-md border object-cover"
            />
          ) : (
            <div className="flex size-16 shrink-0 items-center justify-center rounded-md border border-dashed text-center text-xs text-muted-foreground">
              No image
            </div>
          )}
        </div>
      )
    },
  }),
])
