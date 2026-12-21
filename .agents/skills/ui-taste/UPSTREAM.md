# UI Taste source and review

- Repository: <https://github.com/alfredisabug/skills>
- Commit: `5e68c4c31f94a4a05a64d1bb6206fdeeef722ce1`
- Package: `skills/engineering/ui-taste/`
- Upstream package version: `uizze-design-v14`
- License: Apache-2.0, with the package `NOTICE` retained in this folder.

The upstream package tree contained 26 payload files and `CHECKSUMS.sha256`. All 26 listed payload hashes passed `sha256sum -c` against files fetched from the pinned commit. The local skill is a DeesseJS-authored adaptation informed by the upstream skill and its polish, anti-slop craft, audit, and visual-verification guidance.

The package has no binary assets. Its skill text references a hosted banner, optional paid Uizze MCP retrieval, and local playbooks. Those assets and remote retrieval are not used here. The optional `scripts/verify-visual-evidence.mjs` was read but not copied or run. It reads local receipt and artifact files and checks hashes and declared coverage; it does not judge visual quality or prove an inspection occurred. No upstream scripts, dependency, installer, image-generation path, or paid service is part of this local skill.
