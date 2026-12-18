# ADR 0020: Own a Curated Standard Grammar Catalog

## Status

Accepted

Last updated: 2026-12-19

## Context

The native runtime and binary asset format are already independent of Shiki.
The language catalog still came from Shiki's generated modules, including its
selection, metadata, and rewritten regex patterns. Issue #152 asks for owned
sources, useful defaults, and an extension path for languages outside that set.

CDN loading means reducing the catalog does not reduce a consumer's downloaded
payloads. The reason to curate is maintenance, provenance, and predictable
language coverage.

## Decision

- Ferriki owns the repository configuration in
  [`assets/grammars/repositories.json`](../assets/grammars/repositories.json)
  and language selectors in `catalog.json`. `sources.json` is a generated lock:
  one resolved commit per configured repository, the collection's submodule
  pins, and each original and normalized file's SHA-256 and license notice.
- Prefer maintained collections. The initial configuration uses VS Code and
  GitHub Linguist. Specialist grammars follow Linguist's aggregate pin rather
  than independent repository heads. Six justified exceptions provide Angular,
  Vue, Svelte, Astro, HTML/SVG tagged-template injections, and CSS-in-JS.
- Read the two generated Styled Components grammars from the Open VSX
  distribution. Pin the extension version, archive SHA-256, and corresponding
  Git commit. Prepare and verification extract the same data members from the
  archive without invoking the extension or its build. The license text in the
  VSIX must match the pinned Git license (#418).
- Select common programming, web, document, configuration, and infrastructure
  languages by practical coverage. Primary languages are configured explicitly;
  supported required dependencies are discovered transitively. This is a
  maintained selection, not a popularity ranking or a promise to reproduce
  Shiki's entire catalog.
- Keep first-party TextMate sources in `assets/grammars/local/` under the MIT
  license. FCL and gettext share the ICU grammar. Local Mermaid injections
  supplement the Linguist grammar where Ferrigura supports additional syntax.
  Markdown loads local block and inline injections for Ferromark Flavored
  Markdown. The `ffm` and `ferromark` aliases share the existing `markdown`
  registration and its optional embedded languages.
  The source lock pins each file by path and SHA-256. Raw, normalized and
  compiled objects follow the same publication process as external grammars.
- Use `--locked-repositories` to change first-party files or select modules from
  the accepted Linguist snapshot. Use `--locked` to replay an accepted
  candidate, including the recorded first-party file hashes.
- Embed ICU in gettext message fields, including classic plural forms. Literal
  braces in a classic PO file can receive ICU scopes. Context and comments keep
  their gettext scopes. ICU state continues across quoted lines. A keyword
  split inside its name across two physical lines cannot receive a single
  keyword scope in a line-oriented TextMate grammar.
- Required dependencies are included transitively. Lazy embeddings name only
  languages in the standard catalog; applications explicitly load these or
  register external grammars. An optional GLSL embedding in C++ and its macro
  grammar is excluded because its previous source has no license notice.
  It remains an explicitly recorded external scope, `source.glsl`.
- JavaScript, TypeScript, JSX, and TSX load the standard HTML/SVG and CSS-in-JS
  injections automatically. Their dependency closure supplies HTML, stylesheet
  declarations, and template interpolation without extra consumer configuration.
- `prepare-grammar-update.mjs` resolves each repository ref once and creates a
  separate candidate and change report. VS Code discovery reads
  `contributes.grammars`; Linguist discovery reads its pinned aggregate tree and
  `.gitmodules`. It converts JSON, YAML, XML PLIST, and data-only CSON to JSON. YAML
  variables expand with cycle checks and limits of 8 MiB total expanded
  output, 16 MiB cumulative intermediate variable output, 100,000 substitutions,
  and 64 nested variables. Imports have an 8 MiB limit and a 60-second request
  timeout. No Shiki build or package is needed for sync.
- `--locked` reproduces accepted snapshots without resolving moving refs.
  Native candidate validation precedes application. While local preparation
  resolves repository refs in `prepare-grammar-update.mjs`, the weekly/manual
  Grammar updates workflow resolves all configured repository refs once in a
  trusted read-only `resolve-base` job, passes immutable `repo_pins` to both
  `prepare` (which runs the compatibility gate and corpus checks) and an
  isolated read-only `verify` job. Both jobs use the repository token for
  GitHub API reads and the anonymous public API for the configured Liquid
  module inventory. The `verify` job rebuilds the publish bundle from
  `BASE_SHA` and the locked pins using the locked Node grammar converters and
  `ferriki-asset-gen`, compares every file byte-for-byte, and uploads the
  verified review diffs. A separate write-scoped `publish` job then
  verifies the bundle digest, uploads source and compiled objects to Bunny
  Storage, and creates or refreshes one draft update PR on its dedicated
  `codex/grammar-updates` branch. A manual commit on that branch stops automatic
  replacement; concurrent changes are protected by a push lease. Merging and
  releasing remain maintainer actions. Normalized diffs remain workflow
  artifacts. Commit and payload hashes are generated, never maintained by hand.
  Newly discovered primary languages appear in the report instead of silently
  becoming defaults.
- Sublime's `.sublime-syntax` context-stack format and Tree-sitter descriptors
  are outside this TextMate converter. Supporting either needs a separate
  behavior-preserving port, not a YAML or JSON format conversion.
- Regex patterns are retained as authored except for narrow, reviewed grammar
  adaptations, such as Lit's SVG tag, interpolation in quoted attributes, and
  whitespace in Styled JSX templates.
  Local adaptations are small patches with
  a reason and an expected old value. Changes to that old value
  fail the sync for review. Advisory backtracking diagnostics remain the
  separate contract described in ADR 0014 and issue #153.
- The npm package provides `ferriki grammar fetch` for local files, direct
  `https://` URLs, and commit-pinned GitHub files (rejecting traversal or
  malformed path segments) containing JSON TextMate grammars. Remote downloads
  require direct `https://` without credentials, plaintext HTTP, or HTTP
  redirects and enforce response-size (8 MiB) and request-timeout (60 s) bounds;
  local files are likewise bounded to 8 MiB. It validates
  registration and compilation with the native runtime, writes a reusable
  registration plus provenance lock, and supports an expected SHA-256.
  It does not execute extension code or install a VS Code extension.
- Users load the result through existing `langs`/`loadLanguage` registrations.
  Rust consumers use `register_language` or `register_language_json`.
  External dependencies and injections are explicit registrations.
- External source snapshots and generated files are materialized locally and ignored by
  Git. `assets/catalog.json` owns the compiled catalog metadata and theme source
  hashes; `sources.json` owns grammar source hashes. Bunny stores original,
  normalized, and compiled grammar bytes under `<id>/<short-hash>` and themes under
  `themes/<id>/<short-hash>`, using eight-character Base62 short hashes
  (`storageLayout: "language-hash-v2"`). ADR 0013 defines publication and legacy URL handling.
  The compatibility mirrors remain immutable test references.

## Consequences

- Core and backend languages work through the existing lazy CDN path, with
  aliases and required embedded grammars. First use still needs network access
  or a prepared cache (ADR 0013).
- Languages removed from the former catalog need external registration.
  The initial catalog transition ships in 1.1.0 under the one-time exception
  below. Removed IDs remain usable through external registration; adding
  standard languages is additive. Future removals of documented standard IDs
  or aliases require the normal major-release process.
- Shiki's full/web bundle-count snapshots no longer describe the product.
  They are explicitly excluded in the compatibility manifest. The release
  gate instead checks source hashes, catalog coverage, native compilation of
  every standard grammar, and external import behavior, while retaining the
  supported Shiki HTML fixtures.
- Historical loaded-language metadata expectations use reviewed Ferriki
  fixtures in the compatibility harness. The adapter changes only ID/alias
  list or count assertions; every HTML and theme snapshot remains unchanged.
- Immutable YAML color/merging fixtures retain their pinned grammar data in
  the native compatibility adapter. Current corpus comparisons register the
  same current grammar data in each engine; catalog updates do not silently
  compare different grammar versions.
- Native and WASM TextMate output agreement remains mandatory. The current
  VS Code YAML grammar uses a multi-codepoint hex escape that Shiki's
  JavaScript converter cannot translate. Only that precise conversion failure
  is reported as unsupported; it produces no timings or full-corpus JS totals.
  Unrelated conversion errors and HTML differences still fail validation.
- The dated TIOBE benchmark keeps its wider corpus by registering nonstandard
  grammars from its development-only reference package. Those test inputs do
  not enter the published standard catalog.
- The public CLI intentionally accepts JSON only. Users convert other formats
  before importing. Repository discovery and format conversion are provided by
  the maintainer pipeline.

## Release scope

Ship this initial catalog transition as Ferriki 1.1.0. This is a one-time
exception during the initial 1.x adoption period, limited to the standard
grammar selection and its IDs and aliases. It establishes the owned catalog
now rather than retaining the Shiki-derived selection through another major
cycle. Applications using a removed ID must register that grammar externally;
the [grammar guide](../docs/grammars.md) documents this migration. Existing
loading and rendering APIs and the theme catalog retain their contracts.
Future catalog removals and changes to other stable APIs follow the normal
semver policy; the published Rust semver gate remains in force.

The follow-up commit carries `Release-As: 1.1.0`; the PR's commit override
carries the same target for squash merges. This overrides the earlier major
marker for this transition without rewriting branch history or changing
global Release Please versioning. Release Please owns the synchronized
package and crate version updates.

## History

- 2026-10-12: Accepted and implemented for #152: repository snapshots from two
  collections and five justified exceptions, generated locks, candidate/replay
  commands, dependency closure, a weekly review workflow, and a native-validated
  external JSON importer.
- 2026-10-12: Added Zig, Elixir with EEx support, Gleam, Luau, Nix, and GDScript
  through the existing Linguist collection. Retained upstream TextMate formats
  and Apache-2.0 notices without adding source exceptions or syntax converters.
- 2026-10-12: Added Handlebars, Liquid, and Glimmer through the existing
  collections. Added the maintained Styled Components source for CSS-in-JS,
  automatic JavaScript/TypeScript/JSX/TSX injections, Lit SVG templates, and
  frontend behavior checks against the WASM reference.
- 2026-10-12: Documented maintainer activation, local updates, and review. The
  scheduled workflow refreshes one draft PR, preserves manual branch changes,
  and validates the complete candidate before publishing an update.
- 2026-10-13: Integrated with the released 1.0 baseline. Renumbered this record
  to 0020 because 0019 records Shadow DOM presentation, and classified the
  removal of standard IDs and aliases as a major-version transition.
- 2026-10-13: Targets 1.1.0 with a one-time exception for the initial standard
  catalog transition. Retains external-registration migration guidance and
  the normal guarantees for future catalog changes, stable APIs, and Rust.

- 2026-10-13: Keeps only selection, provenance, patches, notices, and catalog
  metadata in Git. Publishes immutable language/theme hash objects to Bunny,
  with normalized update diffs retained as review artifacts.
- 2026-10-21: Added byte, substitution, and recursion-depth bounds to YAML
  variable expansion during source sync, including a cap on intermediate output
  generated across nested references.
- 2026-11-23: Added pinned, first-party grammar sources for FCL, shared ICU in
  FCL and gettext, and Mermaid injections tested against Ferrigura's diagrams.
- 2026-11-26: Hardened `ferriki grammar fetch` to require direct `https://`
  URLs without credentials or HTTP redirects and reject traversal or malformed
  path segments in `github:` sources (#386).
- 2026-11-26: Updated Bunny Storage object paths from `<id>/<sha256>` to
  eight-character Base62 `<id>/<short-hash>` and `themes/<id>/<short-hash>`
  (`storageLayout: "language-hash-v2"`) (#391).
- 2026-11-27: Split automated grammar updates into `resolve-base`, `prepare`,
  isolated `verify`, and write-scoped `publish` jobs so repository pins are
  resolved once up front and the compiled publish bundle is independently
  rebuilt and digest-verified before Bunny Storage upload (#387).
- 2026-11-30: Hold Styled Components at its accepted commit after upstream
  removed the two generated JSON grammar files (#417, #418).
- 2026-11-30: Read Shopify Liquid's pinned inventory through GitHub's public
  API because Shopify restricts authenticated requests by IP (#417).
- 2026-12-08: Use the hash-pinned Open VSX distribution for both Styled
  Components grammars and carry forward Ferriki's multiline Styled JSX patch
  (#418).
- 2026-12-19: Highlight Ferromark syntax in the standard Markdown grammar
  and keep YAML and TOML embeddings lazy (#434).
