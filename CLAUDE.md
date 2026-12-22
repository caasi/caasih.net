# Repository Guidelines

## Project Structure & Module Organization
Source lives in `src/` with entrypoints such as `index.jsx` and `Root/`. Feature code sits in `components/`, `pages/`, and `store/`; content is under `data/` and `md/`. Legacy/static surfaces live in directories like `src/ld25`, `src/ld26`, `src/ld28-*`, `vr/`, `reward/`, `strokes/`, and old templates such as `src/*.jade`; treat these as preservation targets, not rewrite candidates. `.bs.js` files are generated from Reason/ReScript—leave them untouched. Vendor utilities stay in `lib/`, configs in `config/`, and `dist/`, `output/`, `coverage/` are disposable outputs.

## Build, Test, and Development Commands
- `yarn start` – launch webpack dev server plus the ReScript watcher.
- `yarn dev` – regenerate the md-twins manifest, clean stale bundles, then start `webpack-dev-server`. It does not compile ReScript, and `*.bs.js` is gitignored, so run `yarn re:build` first or use `yarn start`. The manifest step is idempotent (no rewrite when content is unchanged) so webpack's file watcher is not invalidated on repeated boots.
- `yarn build` – production pipeline: `build:md-twins-manifest` → `build:webpack` → `build:snapshot` (`react-snapshot`) → `clean:manifest` → `build:feed` (RSS via `scripts/generate-feed.js`) → `build:robots` → `build:sitemap` → `build:md-twins`. The md-twins manifest lands at `src/generated/md-twins.json` (gitignored) so the Post component can advertise its markdown twin at bundle time. Both `yarn start` and `yarn dev` regenerate the manifest automatically, so the manifest needs no extra prep on a fresh clone.
- `yarn test` – Jest single run; `yarn test -- --watch` for iteration; `yarn test -- --coverage` before major submissions.
- `yarn build && yarn deploy` – publish `dist/` to GitHub Pages via `gh-pages`. Run `yarn build` first. Yarn 4 does not run `pre`/`post` scripts, so the `predeploy` script in `package.json` never runs. On 2026-10-27, a `yarn deploy` without a build published an old `dist/`, and `/` and `/sitemap.xml` returned 404 until the next deploy.
- `yarn lint` / `yarn prettier` – enforce ESLint and Prettier defaults before pushing.
- `yarn typecheck` – run `tsc --noEmit` on `src/**/*.ts(x)`. Run it before you push a change to a `.ts` or `.tsx` file.
- `yarn re:build` – regenerate Reason/ReScript output when the watcher is stopped.

## Toolchain Pinning
- Node 24, pinned in `.nvmrc`. `engines` in `package.json` allows `">=20 <25"`.
- Yarn 4 via `packageManager: yarn@4.10.2`. `.yarnrc.yml` is in the repository and sets `nodeLinker: node-modules`.
- TypeScript supported alongside JS/ReScript (`tsconfig.json`, `jest-ts-transform.js`; `.ts`/`.tsx` covered by `yarn prettier`). webpack and Jest compile `.ts` with swc, which removes types and does not check them. Only `yarn typecheck` finds a type error.
- `AGENTS.md` is a symlink to `CLAUDE.md` — edit `CLAUDE.md` only.

## Coding Style & Naming Conventions
The repository Prettier profile enforces two-space indent, single quotes, no semicolons, and ES5 trailing commas. Keep React components PascalCase with colocated `index.css` styles. Reason/ReScript modules expose camelCase bindings; never edit the compiled neighbours. Prefer surgical fixes over large refactors in legacy areas; avoid class-to-hooks rewrites or framework churn unless explicitly requested for the touched page. Run `yarn lint` to catch React/JS concerns.

## Legacy Preservation Policy
This repository intentionally keeps older technology to preserve existing static pages and historical experiments.
- Preserve URL structure, rendered markup shape, and page behavior for archived content unless a task explicitly allows breaking changes.
- Do not remove legacy directories, old templates, or build scripts just because they look outdated.
- Avoid dependency/toolchain major upgrades as drive-by changes; propose them separately with clear migration and rollback notes.
- When touching legacy pages, prefer minimal, local edits and document any behavior change in the PR description.
- Treat `NODE_OPTIONS=--openssl-legacy-provider` usage as deliberate compatibility glue in current scripts.

## Agent-Readiness Scope
This site is a static build hosted on GitHub Pages behind Cloudflare; it has no API, no auth, and no MCP server. The `isitagentready.com` scanner targets API/agent-serving sites, so a low score is expected and acceptable here.
- In scope: `robots.txt` (with User-agent rules, AI-bot rules, `Content-Signal`, and `Sitemap:`), `sitemap.xml`, RSS/Atom feeds, and per-post markdown twins at `/posts/{slug}.md`.
- Out of scope: `Link` response headers, `Accept: text/markdown` negotiation, `/.well-known/api-catalog`, OAuth discovery, OAuth protected-resource metadata, MCP server card, and agent-skills index. These require either edge logic (Worker/Transform Rule) or real backing services; do not fabricate them to chase scanner points.
- If a future change introduces a real API, MCP server, or edge layer, revisit this list then — not before.
- WebMCP is in scope for an interactive page. Its tools run in the page, so it needs no edge logic and no backing service. With these tools, the reader's own agent can change the page while the reader watches. `/playground/map` is the first page with tools (`src/pages/Playground/Map/MinimumMap/`):
  - `tools.ts` parses the arguments of each tool call. The JSON Schema of a tool only describes the input to the agent. It does not check the input.
  - Known limit: the parser accepts any finite number and any count of rectangles. A very large value or count only slows down the page of the reader, because the agent is the reader's own.
  - `webmcp.ts` loads `@w3c/webmcp-polyfill` only when the browser has no native `document.modelContext`.
  - `config/base.js` lets swc compile the polyfill, because the parser of webpack 4 cannot read its syntax.
  - `src/types/webmcp.d.ts` adds the WebMCP types. Do not add `webmcp-types` to `types` in `tsconfig.json`: that entry stops the automatic load of `@types/jest`, and every Jest global becomes a type error.
  - WebMCP is a Community Group draft, and its API still changes. Read the release notes of the polyfill before you update it.

## Polyglot Contributions
Treat the site as a multi-language playground: JavaScript, TypeScript, PureScript, ReScript, or any toolchain that compiles to HTML/CSS/JS is welcome. When adding a language, document the build steps and shared targets so other contributors can reproduce the pipeline.

## Testing Guidelines
Jest powers unit tests; see `src/Root/Root.test.jsx` for structure. Add new suites as `*.test.jsx` or `*.test.ts` beside the code they exercise. Use `yarn test` for single runs, `yarn test -- --watch` while iterating, and `yarn test -- --coverage` before major submissions. For legacy/static edits, also run `yarn build` and spot-check affected pages in `dist/`.

## Commit & Pull Request Guidelines
Follow Conventional Commits (`feat:`, `fix:`, `chore:`) with imperative, scoped messages under 72 characters. Pull requests should summarise changes, list verification steps (commands, screenshots for visuals), and link issues or posts. Call out legacy pages/routes touched and whether behavior is intentionally unchanged. Ensure `yarn build` and `yarn test` pass locally before requesting review.

## Deployment & Snapshot Notes
Production builds rely on `react-snapshot`; run `yarn build` to refresh `dist/` and inspect output before publishing. `yarn deploy` pushes the snapshot to GitHub Pages. Adjust `reactSnapshot.snapshotDelay` only when new pages need extra render time.

react-snapshot renders each page in jsdom 9, which has no `AbortController` and other newer browser APIs. The pre-render runs module-scope code, the constructor and `render` of a class component, and the body of a function component (with its `useState` initializers). It does not run `componentDidMount` or `useEffect`. Use a newer browser API only in `componentDidMount`, `useEffect` or later. Exception: if the snapshot must show the result of the API, you can call it during render. Then make sure that the code checks that the API exists, and give a fallback (for example `decodeUtf8` in `src/lib/ffxiv-strat/utf8.ts`). When one page throws, react-snapshot ends its crawl, no later page is saved, and `yarn build` still exits 0. Before `yarn deploy`:
- Make sure that the build output has no line that starts with `🔥`. react-snapshot writes this line when it ends the crawl early.
- Compare the second path of each `Saving` line of this build with the HTML pages of the live `gh-pages` branch (`git fetch origin gh-pages && git ls-tree -r --name-only origin/gh-pages | grep '\.html$'`). A page without a `Saving` line was not saved. The one exception is `200.html`: react-snapshot moves `index.html` to `200.html` before the crawl. Do not compare the files in `dist/`: `yarn clean` does not remove the pre-rendered pages, so an old copy can still be there.
- Make sure that no saved page shows the error of a missing API (`is not defined`) or the error markup of `/playground/ffxiv-strat` (`<strong>Error:</strong>`): `grep --recursive --files-with-matches --extended-regexp 'is not defined|<strong>Error:</strong>' dist --include='*.html'` must print nothing. A page that catches an error during the pre-render saves the message as its content, and the crawl goes on, so the two checks above do not find it.
