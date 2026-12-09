# packages/api-host

This package owns first-party server composition: the outer Hono middleware, Deesse host configuration, the configured Better Auth singleton injection, and the database adapter supplied to Deesse.

`packages/api` owns all product HTTP and oRPC routes. Keep route policy, product handler logic, session requirements, and error mapping there. The Deesse RPC path adapter forwards once to the based product app so product middleware and the product router remain the only execution path.

Do not configure a second auth instance, schema, plugin list, or database. Keep API auth and RPC paths imported from the public `@workspace/api` exports. Keep the Next bridge in `apps/app` on Deesse's public `deesse/next` export.

Run the package build through Turbo so `packages/api`, Deesse, the adapter, and their public `dist` exports are built first.
