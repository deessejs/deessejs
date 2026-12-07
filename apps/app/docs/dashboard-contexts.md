# Dashboard context boundaries

Organization data comes from the organization layout's member-scoped API read. The client projection contains only the organization ID, slug, display name, and role used to render client-side dashboard controls. Project data comes from the nested project layout's organization-scoped API read. Its projection contains only the organization ID and slug, project ID, and display name. API procedures remain responsible for authorization. Context roles only control visible affordances.

The provider keys include the owning IDs and the projected display fields. A route switch or a refreshed server projection remounts the provider, so state from the previous organization or project cannot carry into the next scope. `refresh()` asks Next to reread the layouts. `update()` applies a confirmed display-name change in the current scope.

## Organization routes

| Route | Context use | Server data that remains |
| --- | --- | --- |
| `/[organization_slug]/home` | None. It is a Server Component. | Reads the organization to render its name and links. |
| `/[organization_slug]/projects` | `OrganizationProjectsPage` reads slug, name, and role from context. | Loads the project list used by the page. |
| `/[organization_slug]/projects/import` | `GitHubRepositoryBrowser` reads the slug from context. | The Server Component keeps the name, slug, role affordance, and GitHub installation status needed for its page. |
| `/[organization_slug]/blocks` | Focused client children read organization scope from the existing organization layout provider; local form and submission state stays with the relevant child. | Loads the blocks shown by the page. |
| `/[organization_slug]/blocks/browse` | None. This is the public blocks catalogue. | Loads the public catalogue. |
| `/[organization_slug]/templates` | Focused client children read organization scope from the existing organization layout provider; filters and template actions own state in the table or action child. | Loads the templates shown by the page. |
| `/[organization_slug]/templates/browse` | None. This is the public templates catalogue. | Loads the public catalogue. |
| `/[organization_slug]/settings` | None. Redirect only. | Route parameters determine the redirect target. |
| `/[organization_slug]/settings/organization` | None. The profile page receives editable profile fields from the server. | Reads the full organization profile and logo state used by the form. |
| `/[organization_slug]/settings/members` | `MemberManagement` reads organization ID, slug, and role from context. | The layout's membership read gates the route; the client queries member and invitation data. |
| `/[organization_slug]/settings/billing` | None. Billing uses organization and subscription data. | Reads the organization and billing state needed by the screen. |

## Project routes

| Route | Context use | Server data that remains |
| --- | --- | --- |
| `/[organization_slug]/projects/[project_id]/home` | None. It is a Server Component. | Reads the project details and organization name shown on the page. The shared request cache reuses the project lookup from the layout. |
| `/[organization_slug]/projects/[project_id]/settings` | `ProjectGeneralSettings` reads scope IDs, name, role, refresh, and update from context. | Reads only the repository name and configuration path shown by General settings. |
| `/[organization_slug]/projects/[project_id]/databases` | `ManagedDatabasesPage` reads project ID and organization slug from context. | The project layout performs the existence and membership-scoped project lookup; the client queries database rows. |
| `/[organization_slug]/projects/[project_id]/databases/[database_id]` | `ManagedDatabaseDetail` and its data/connection sections read project ID from context. | Keeps the database ID and the section's URL path, plus the database lookup used for server-side route/loading behavior. |
| `/[organization_slug]/projects/[project_id]/databases/[database_id]/connection` | `ManagedDatabaseDetail` reads project ID from context. | Keeps the database ID and connection URL, plus the database lookup used for route/loading behavior. |
| `/[organization_slug]/projects/[project_id]/databases/[database_id]/data` | `ManagedDatabaseDetail` prefers the project context. | Keeps the database ID and data URL, plus the database lookup used for route/loading behavior. The explicit `projectId` prop is retained as a fallback adapter for the independent, unstacked Viewer PR #670. The new ViewerPage in that PR also keeps its explicit `projectId` prop until both changes are integrated. |

The workspace sidebar remains pathname-driven. It sits outside the page provider and owns route selection already, so using project context there would introduce a second selection source. Server Components also cannot read client Context. Pages that need organization or project values to render server data therefore keep their server reads and pass only the page-specific fields required by client components. The ViewerPage's project ID is the one intentionally deferred transit prop because PR #670 must remain independently buildable without this provider branch.
