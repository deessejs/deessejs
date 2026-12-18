# Fumadocs workspace app block fixture

This local fixture proves the workspace-app block contract. It includes a real Fumadocs MDX collection, docs routes, search, `llms.txt`, `llms-full.txt`, Markdown routes, and generated OG images. It is not published in the official block registry.

From a pnpm workspace root, preview with:

```sh
deessejs block add ./apps/cli/test/fixtures/fumadocs-block --name handbook --dry-run
```

Apply with `--name handbook --yes`; the app directory and package name become `apps/handbook` and `handbook`. The default is `apps/docs` and package name `docs`.

The app is self-contained and does not change the root catalog, root scripts, CI, existing app manifests, or `deesse.json`. Run `pnpm install` at the workspace root. The app scripts generate Fumadocs MDX and Next route types when you run `dev`, `type-check`, or `build`. Deploy using the generated app directory as the hosting project root.
