# ADR 0013: Standard Assets Loaded From a Release-Pinned CDN Mirror

## Status

Accepted

Last updated: 2026-12-19

## Context

[ADR 0006](0006-lazy-shiki-asset-loading.md) made standard grammars and themes
lazily loaded data, and [ADR 0012](0012-publishable-rust-highlighter.md) made
asset providers explicit catalogs backed by a directory or embedded bytes. Both
still assume that every consumer receives the complete standard catalog.

That assumption now dominates the package size. Measured on the 0.4 releases:

- `@ferriki/core` packs 9.0 MB of files once the duplicated Linux addon is gone.
  8.8 MB of that are grammar and theme payloads (261 grammars, 66 themes). The
  manifests add 119 KB and the JavaScript, types and docs 106 KB. The platform
  addon adds about 2.4 MB.
- The catalog is heavily skewed. `emacs-lisp` alone is 770 KB and `cpp` is
  465 KB. A theme is about 11 KB. A typical project uses a handful of languages
  and one or two themes.
- The `ferriki` crate ships no assets. Rust consumers on crates.io have no
  supported way to obtain them other than copying `assets/standard` from this
  repository.
- A native Ferromark + Ferriki combination package would have to carry the full
  catalog, which makes it several times larger than Ferromark itself.

One package per language, as Shiki's `@shikijs/langs-*` layout suggests, would
multiply the release matrix by more than 300 packages. That is not acceptable
for a project that already publishes eight npm packages and three crates per
release.

Every release commit already contains the generated payloads under
`assets/standard/`. GitHub serves any file of a public repository by ref and path
from `raw.githubusercontent.com`, for a tag and for a commit SHA alike. Verified
for `assets/shiki/languages/typescript.fkgram`: both refs of the 0.4.0 release
return the committed bytes. The same host cannot serve a blob by its hash
alone (404), and the REST API that can is rate-limited. `raw.githubusercontent.com`
also sends only `Cache-Control: max-age=300`, so it is an origin, not a CDN.

The binary asset format is internal and versioned. A release must never load a
payload written for an incompatible format version.

## Decision

Standard grammar and theme data lives in Bunny Storage, served through
`assets.ferriki.dev`. Git owns the selection, provenance, patches, license
notices, and the small reviewed `assets/catalog.json` lock. Original sources,
normalized JSON, binary payloads, and generated catalog indexes are ignored
local build artifacts, not committed repository data.

An explicit protected-download mode authorizes cache misses through the
Ferriki issuer and fetches a short-lived URL from the protected CDN. It keeps
the same release-pinned sizes, hashes and cache, and never sends the issuer
bearer to a mirror or the CDN. Public loading remains available during the
migration; protected mode fails closed rather than falling back to it.

- **Shared SDK.** Both clients use app-tracking 0.14.0 for public CDN,
  custom mirror and signed downloads. The SDK owns authorization for signed
  assets, bounded streaming and verification. Ferriki supplies the manifest
  pins, selects retries and its User-Agent for direct downloads, and owns
  cache publication. Node stages the published SDK, worker and license notices
  unchanged for offline installs.
  Both paths use the same [optional reporting](../docs/reporting.md) boundary.
  Only explicit sessions can record verified transfers, successful language
  use and dependency registrations. Consent, state, background upload and
  authenticated deletion belong to the SDK. Asset hosts never receive reporting
  credentials or identity. The build token goes only to the protected issuer.
- **Immutable objects.** Grammar objects use `<canonical-language-id>/<short-hash>`;
  themes use `themes/<theme-id>/<short-hash>`. SHA-256 covers every byte of the
  original source, normalized source, or compiled payload. The URL uses eight
  Base62 digits; the catalog keeps the complete SHA-256 for integrity. Equal bytes reuse
  an object. Changed bytes use a new name. Aliases resolve to the canonical ID.
- **Pinned catalogs.** Each package/crate version carries its fixed catalog,
  payload digests, sizes, and binary format versions. The release manifest's
  `storageLayout: "language-hash-v2"` selects short Base62 URLs; v1 retains
  full SHA-256 names. Base62 encodes the first 64 digest bits modulo `62^8`,
  using `0-9A-Za-z` and zero padding to eight characters. A colliding object
  name stops publication without an overwrite. Its optional `commit`
  records release provenance and does not choose the new object's location.
  The absent layout still resolves legacy `<commit>/assets/shiki/<path>` URLs
  for custom mirrors; the public CDN no longer hosts them.
- **Optional bytecode.** Each language also has a compressed `.fkbc` sidecar
  in the same immutable language namespace, pinned independently by digest,
  size and the combined sidecar version. Node and Rust load it alongside the grammar;
  failures fall back to compiling the verified source. No sidecar is required
  for offline use ([ADR 0021](0021-precompiled-pattern-sidecars.md)).
- **Offline compilation.** Rust's build script encodes the reviewed catalog
  metadata into `OUT_DIR` through `ferriki-asset-gen`. Compiling a crate requires
  neither Node nor downloads. Node generates the same tiny indexes from the
  lock when preparing its package. Both packages exclude source/payload data.
- **Materialization.** `scripts/materialize-assets.mjs` verifies cached files
  or loads immutable objects for repository tests and regeneration. Sources
  retain pinned upstream URLs and hashes as reconstruction inputs. The initial
  migration records a fixed Ferriki snapshot for existing theme sources and
  payloads; explicit bootstrap mode seeds storage before the new origin exists.
  Every reconstruction is checked against the accepted digest and size.
- **Sync and publication.** ADR 0020's weekly/manual workflow prepares sources,
  converts and compiles them, checks native compatibility and output agreement,
  then uploads original/normalized sources and payloads. It opens an update PR
  containing metadata and license changes. Normalized source diffs and the full
  candidate remain downloadable review artifacts. New files reach consumers
  when a release adopts the reviewed catalog, not when upstream moves.
- **Append-only uploader.** `scripts/publish-assets.mjs` preflights the complete
  local upload set. It reads any existing storage object and skips matching
  bytes. A mismatch or failed request stops publication; it never deletes or
  repairs a published object. New uploads are downloaded again and verified.
  Redirects are rejected, and the zone key is sent only to Bunny's Storage API.
  The explicit manual bootstrap-cleanup mode can remove verified, unreleased
  full-hash migration copies and the temporary upload directory after short-name
  CDN verification succeeds. Unexpected files or different bytes abort cleanup
  before deletion. Scheduled updates and ordinary releases never enable it.
  A separate manual retirement removes only the 94 complete version-2 prepared
  packages after verifying their cooperating replacements. This is an explicit
  pre-adoption cutoff, including those referenced by 1.2.0; see the
  [migration note](../docs/migrations/complete-prepared-packages.md).
- **Release gate.** Before either registry publishes, the release-source gate
  materializes the accepted snapshot and verifies its immutable storage objects.
  Public npm verification checks every payload through the CDN by SHA-256 and
  size. Package/crate version updates remain owned by Release Please.
- **Hosting.** The `ferriki-assets` pull zone uses the `ferriki-assets`
  Storage Zone as its default origin, with no GitHub origin or path-specific
  Storage Zone override. Access rules permit only canonical ID/eight-character
  Base62 language and theme paths; successful immutable responses have a
  one-year cache lifetime. Commit-based hosted URLs were retired on
  2026-10-16 (#267); see the [migration note](../docs/migrations/legacy-cdn.md).
  The hostname stays
  `assets.ferriki.dev`, so the provider can change without changing clients.
- **Caching and integrity.** Downloads are verified before decoding or caching.
  The local cache uses one file per digest and deduplicates across releases.
  Size, digest, or format mismatches fail and are never cached. Public mirrors serve identity-encoded
  bytes. Node uses the global HTTP and HTTPS agents. The optional Rust
  `remote` feature uses ureq/rustls and the platform trust store. Both clients
  allow up to three attempts within a 60-second deadline per public asset. Transient connection/stream
  failures and HTTP 408, 429 and 5xx responses use 250/500 ms backoff.
  The SDK honors `Retry-After` delays of up to five seconds. Invalid or longer
  delays stop retries. Permanent HTTP, certificate,
  filesystem and integrity failures are not retried. Both transports refuse HTTP
  redirects, and remote mirror base URLs require `https://` without credentials,
  query strings, or fragments (`http://` is restricted to loopback hosts for
  local test mirrors). HTTP `localhost` maps to `127.0.0.1`. Offline cache loads
  ignore unreferenced mirror URLs. Node shares the complete retry operation
  between concurrent callers. Rust verifies the received bytes before writing the
  cache through exclusive temporary files and reuses a verified concurrent cache
  entry when a rename race occurs. Worker limits and cache locations are unchanged.
  Prepared sidecars additionally pin the decoded container's SHA-256 and size.
  Their first load writes verified, uncompressed bytes atomically under
  `decoded/<sha256>`. A small atomic `.verified` receipt records the verified
  file's size and modification time.
  Later processes compare this state before and after reading. An unchanged
  local file skips SHA-256 and Zstd; a changed file or missing/invalid receipt
  requires SHA-256 again. The receipt is a local change detector, not an
  authenticated artifact: the decoded cache directory is trusted local state.
  Ferroni still validates indexes and requested records. Planning only checks
  file size. Invalid derived files are discarded
  and rebuilt from the verified transport when available. Persistence failure
  keeps preparation usable without a decoded cache; old manifests keep the
  compressed-only path. Directory and embedded catalogs never create a disk cache.
- **Offline use.** Synchronous loading reads only the populated cache. Prewarm
  the cache, supply a mirror through `FERRIKI_ASSETS_BASE_URL`, or use Rust's
  directory/embedded asset sources. Remote loading is enabled by default in
  Node and opt-in through Rust's `remote` feature. The documented opt-out is
  `FERRIKI_ASSETS_REMOTE=0`; missing offline data names the available remedies.

## Consequences

- Git reviews configuration, pins, hashes, metadata, and patches rather than
  thousands of imported or generated lines. Payload availability depends on
  the storage/CDN, with upstream reconstruction available to maintainers.
- Published immutable Storage objects remain available for the lifetime
  of released versions, except for explicitly documented pre-adoption cutoffs.
  The October 26 cutoff covers only the superseded complete prepared packages;
  grammar, theme, and source objects remain available.
  Storage cleanup requires explicit analysis of every released catalog. The
  automatic updater never performs garbage collection or changes active catalogs.
- Maintainer publication needs a zone-specific Actions secret and non-sensitive
  zone/endpoint variables. Consumer installs need no Bunny credentials.
- The fixed source/payload snapshots can be reproduced and checked independently
  of current upstream heads. Developer tests materialize data before execution;
  ordinary Rust compilation remains network-free.
- No language/theme packages are introduced. Bytecode decompression uses
  Zstd through `ferriki-textmate`.
  First use still downloads only the requested languages, dependencies, and
  themes. The dated 0.4 package-size measurements above remain historical evidence.

## History

- 2026-12-19: Route public CDN and mirror downloads through app-tracking 0.14.0 in both clients (#324).
- 2026-12-18: Use app-tracking for signed downloads and optional reporting while retaining public retry and mirror behavior (#324).

- 2026-11-27: Reuse SHA-256-verified payloads through a bounded one-shot handoff
  between planning/prefetch and immediate catalog decoding in the internal Node
  and Rust remote hosts, eliminate duplicate in-memory SHA-256 passes without
  weakening external `AssetSource` verification, and batch language and theme
  prefetching in Node `createHighlighter` (#394).

- 2026-11-26: Require `https://` (or loopback `http://`) without credentials,
  query strings, or fragments for asset mirror URLs, refuse HTTP redirects in
  both public and protected downloads, and harden cache publication with
  exclusive temporary files and rename-race reuse (#386).

- 2026-11-23: Add explicitly selected protected downloads for the Rust and
  Node asset hosts while retaining the existing public and offline paths.

- 2026-11-11: Retry transient Node and Rust remote asset failures with bounded
  backoff within the existing deadline, preserving fail-fast permanent/integrity
  errors and atomic cache publication.

- 2026-10-26: Retire the 94 superseded complete prepared packages as an explicit
  pre-adoption cutoff. Keep source/grammar/theme objects and verify every
  cooperating replacement before deleting the exact old payloads.

- 2026-10-25: Reuse the verified decoded file state across processes. Trust the
  local cache and use stat-based change detection instead of hashing unchanged
  archives on every start; keep SHA-256 for fills and changed/unrecorded files.

- 2026-10-25: Persist release-verified decoded prepared containers across builds,
  eliminating repeated transport decompression while retaining read-time integrity.

- 2026-10-24: Allow assets-only publication to rebuild new payloads from pinned
  sources, verifying the reviewed lock before uploading missing CDN objects.

- 2026-10-24: Version the optional program/Eager container independently;
  standard CDN objects carry prepared Eager groups in Zstd containers (ADR 0021).

- 2026-10-24: Include optional compressed bytecode in immutable publication,
  download planning and verified catalog loading (#325).

- 2026-09-28: Proposed.
- 2026-09-29: Accepted.
- 2026-09-30: Records the release manifest layout (0.6.x), the Node option and environment variable names decided in #141, and the shipped `AssetSource` trait (0.5.0).
- 2026-09-30: CDN only: the `@ferriki/assets` package and the `ferriki-assets`
  crate are dropped; offline use goes through a mirror or a pre-populated
  cache. Records the Rust `remote` feature: ureq with the OS trust store, the
  cache layout, and the release commit from `.cargo_vcs_info.json`.
- 2026-09-30: Node path: payloads dropped from `@ferriki/core`, downloads run in
  Rust through an N-API async task, the release workflow stamps the commit, and
  the sync/async boundary is recorded.
- 2026-10-01: The post-publish CDN check is in place; ADR 0013 is fully implemented.
- 2026-10-02: Node uses built-in fetch for bounded, digest-checked downloads;
  Rust keeps manifest planning and cache verification, while the optional Rust
  `remote` feature retains its independent ureq transport.
- 2026-10-12: Clarifies that catalog curation (ADR 0020) preserves CDN-only payload delivery.

- 2026-10-13: Moves sources and payloads out of Git into immutable Bunny Storage
  objects keyed by canonical language/theme ID and eight Base62 digits, with
  full SHA-256 integrity checks. Retains
  reviewed metadata locks, offline crate compilation, and legacy release URLs (#152).

- 2026-10-16: Retires hosted commit-based URLs and the GitHub origin (#267).
  Uses Storage as the default origin and limits access/cache rules to short
  Base62 paths. Older catalogs require an update or a custom mirror.

- 2026-10-20: The npm publish job materializes the standard catalog and grammar
  notices before packing, as native builds do. It downloads prebuilt addons, so
  without this step 1.1.1 packed no `assets/standard` and never reached npm.
