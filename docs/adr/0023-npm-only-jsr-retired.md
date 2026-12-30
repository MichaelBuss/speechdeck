# npm only; JSR retired

Every `@speechdeck/*` version ships to npm only. This supersedes the "and JSR" part of ADR 0022; the rest of 0022 (changesets, one Version Packages PR as the only publish lever, trusted publishing, idempotent re-runs) stands.

JSR is retired for all our packages. All five were already on npm, and keeping two registries meant a `jsr.json` per package, a version-sync script, a second pinning scheme (`npm:@jsr/...`) and a second failure mode in every release. The JSR packages stay where they are; a scope admin marks them as moved on jsr.io (description, then archive), which no agent can do.

With JSR gone, its npm layer no longer hides that our npm tarballs shipped raw `.ts`. Node does not strip types under `node_modules`, so a plain `vite` could not load a `vite.config.ts` that imports `@speechdeck/vite` (`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`), and the `create-speechdeck` bin had the same problem. So `core`, `vite`, `solid` and `create` now compile to `dist/` (JS + `.d.ts`) in `prepack`, and their `exports` and `bin` point there. Inside the repo a `@speechdeck/source` export condition resolves siblings to `src/`. The release-guidance comment reads package.json `files` (and `tsconfig.build.json` for what `dist/` is built from) instead of `jsr.json`.
