# Components and Sections registry: first increment

This increment adds global-only draft and publication storage, admin API procedures, and runtime shadcn registry resolution for Components and Sections. It does not change the existing marketing catalogue pages or the currently shipped static registry items.

## Data and access

- `design_system_items` owns a globally unique slug, kind, and current-version pointer. It has no organization or tenant field.
- `design_system_drafts` stores one editable revision per item. Registry files, including TSX, remain plain text. Saving uses an expected revision.
- `design_system_versions` stores immutable metadata, registry manifest and source text, content digest, publisher, and timestamp.
- `design_system_publication_events` records publish, rollback, and unpublish pointer changes.
- `admin.designSystem.*` is behind the API's live global `user.role = "admin"` check. Write procedures check the current database role again inside their transaction.
- Public routes read only the current version. Drafts are not reachable through registry URLs. Immutable version URLs continue to resolve after rollback or unpublish.

The API validates JSON shape, item kind, slug, file paths and targets, file count, text size, and a canonical content digest. The initial dependency profile is empty: drafts cannot request npm packages, development packages, or registry dependencies until a reviewed allowlist and versioning policy exist. It does not compile, evaluate, or render TSX. The install response carries source text. There is no browser preview in this increment, and no preview image is treated as compilation evidence.

The runtime index merges published dynamic items with the existing static items. Static names cannot be reused by new records. Existing `/r/registry.json`, `/r/<name>.json`, `/r/components/<name>.json`, and `/r/blocks/<name>.json` behavior remains available. New items resolve from `/r/components/<slug>.json` or `/r/sections/<slug>.json`; immutable versions resolve from `/r/versions/components/<slug>/<version>.json` or `/r/versions/sections/<slug>/<version>.json`.

## Deliberate follow-ups

1. Add the admin dashboard editor, list/detail pages, and current global-admin page guard.
2. Add a dedicated static read-only preview and signed or raster preview-image flow. Until then, the dashboard has no preview surface.
3. Add Product MCP discovery and management tools with live global-admin checks.
4. Connect the public Components and Sections marketing pages to runtime metadata. Preserve their current route behavior and use a placeholder when no approved image exists.
5. Add a review state and bind review to an exact revision and digest before making publication available in the dashboard.
6. Generate and review the Drizzle migration, then exercise the migration against a fresh database and an existing database in CI.
7. Verify the fixture installation with the pinned official shadcn CLI in CI. The fixture test is intentionally source-only and does not compile or execute installed TSX.

Until these follow-ups land, this is a backend and registry foundation. It is not a complete authoring or preview product. No browser TSX execution, external compiler, sandbox, or new hosting is part of this design.
