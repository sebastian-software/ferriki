# Ferriki troubleshooting

## `No native binary for <platform>-<arch>`

This is the actual loader error when no candidate can be loaded. It lists the
paths tried under the package directory. Check, in order:

1. the matching optional package (`@ferriki/<platform>`) is installed; the
   main package itself ships no native addon;
2. the package was installed with optional dependencies and lifecycle scripts
   allowed by your deployment policy;
3. the target is in the documented CI support matrix (on Linux the loader
   detects glibc or musl and picks the matching sidecar);
4. the Node ABI and native binary were built for the same target.

Do not set a backend switch or install a JavaScript/WASM fallback: Ferriki has
one native runtime and should fail clearly when its target is unsupported.

On an unsupported target, Ferriki reports the complete supported matrix and
the detected platform/architecture/libc.

## `Language \`...\` not found`

Load the language before synchronous rendering, or use the async factory with
the bundled loader:

```js
import { bundledLanguages, createHighlighter } from "@ferriki/core";

const highlighter = await createHighlighter({
  langs: [bundledLanguages.typescript],
  themes: ["nord"],
});
```

Check `bundledLanguagesAlias` when a file extension or common alias is used.
Custom grammar registrations must contain a `name`, `scopeName`, and valid
TextMate patterns.

## `Theme \`...\` not found`

Use a key from `bundledThemes` or load a `ThemeRegistration` with a unique
`name`. The special theme `none` is supported for unstyled output; Ferriki
uses its normal renderer backing internally and returns no theme colors.

## `Shiki instance has been disposed`

The highlighter is no longer usable after `dispose()` or a `using` scope ends.
Create a new instance instead of retaining a disposed reference. This also
applies to `loadLanguage*` and `loadTheme*` calls.

## Long lines or tokenizer time limits

The default per-line tokenization budget is 500 ms. Set
`tokenizeTimeLimit: 0` only for trusted workloads where an unlimited line is
acceptable. `tokenizeMaxLineLength` defaults to unlimited (`0`); when set, a
line at or above the limit is returned as one unstyled token so callers can
identify the degradation instead of receiving misleading syntax colors.
The time budget is best-effort: Ferriki checks it between tokenizer matching
passes and after each pass returns. A pass can run one or more synchronous
regex searches, which cannot be interrupted and may run past the budget. The
overrun is reported as a stopped-early tokenization result.

Ferriki's public highlighter is synchronous after creation. Calls on one
instance are serialized; use one instance per worker for parallel workloads.

## ANSI input is rejected

Ferriki does not parse terminal control sequences. If `lang: 'ansi'` is passed
with ESC bytes, `ShikiError` is intentional. Parse ANSI into styled segments or
strip the control sequences before calling Ferriki.

## Output is escaped incorrectly

Ferriki escapes source text and serializes its internal HAST during HTML
rendering. Transformer and decoration callbacks can change that tree or return
HTML, and Ferriki does not sanitize those changes. Treat callback-generated
markup as application HTML and keep untrusted code and fence metadata on the
escaped side of the Ferromark/Ardo adapter boundary.

## Packed package works in the checkout but not after install

Run the clean-consumer gate from the Node workspace:

```sh
pnpm run build:native
pnpm run check:docs
```

The gate packs `node/ferriki` and the host's platform package, installs both
tarballs into a temporary consumer with lifecycle scripts disabled, and imports
only the installed `@ferriki/core` package. A failure usually means a missing `files` entry, asset, declaration,
or platform sidecar. Inspect `npm pack --dry-run` from `node/ferriki`.

## Missing reports or pending deletion

Check the [reporting session and settings](reporting.md). Verify the host
attached a session, received consent and scheduled background delivery.
Rust hosts must dispatch the worker argument before normal argument parsing.
Offline sessions defer deletion until the worker receives acknowledgement.
A download failure and a reporting failure are independent.

## `Ferriki could not download assets` or `… is not cached`

Standard grammars and themes are not bundled; they are downloaded on first use
from `https://assets.ferriki.dev/<language-id>/<short-hash>` or
`https://assets.ferriki.dev/themes/<theme-id>/<short-hash>`, verified by
SHA-256 and cached ([ADR 0013](../adr/0013-cdn-loaded-standard-assets.md)).

- **`Ferriki could not download assets: … HTTP 404` or a connection error**:
  the mirror is unreachable or does not serve that immutable object. Check network
  access, Node's proxy configuration and `FERRIKI_ASSETS_BASE_URL`. See
  [asset loading](asset-loading.md) for Node-version requirements. Transient
  network errors and HTTP 408, 429 and 5xx receive up to two retries with backoff
  within the asset's 60-second deadline. Longer `Retry-After` requests fail
  rather than retrying early; permanent HTTP and certificate errors fail directly.
  The same retry policy applies to Rust's optional `remote` transport.
- **`… did not match its release-pinned SHA-256`**: the mirror served
  different bytes. Nothing was cached; fix the mirror.
- **`… is not cached … Load it through the asynchronous createHighlighter,
loadLanguage or loadTheme first`**: a synchronous path met a language or theme
  that was never loaded. Load it asynchronously once, or pre-populate the cache.
- **`… remote assets are turned off`**: `remote: false` or
  `FERRIKI_ASSETS_REMOTE=0` is set and the cache lacks the payload.

The SDK uses Node's TLS configuration. For a corporate certificate
authority, set `NODE_EXTRA_CA_CERTS` before starting Node, or enable system CA
loading on a Node version that supports it; see [asset loading](asset-loading.md).

## Offline and air-gapped use

There is no offline package; use one of these instead:

- **Reuse a populated cache.** Run the build once with network access, then
  keep the cache directory (`node_modules/.cache/ferriki` by default, or
  `FERRIKI_CACHE_DIR`) as a CI cache or container layer, and set
  `FERRIKI_ASSETS_REMOTE=0` for the offline runs. The cache holds one file per
  SHA-256 digest; entries never change and are reused across releases.
- **Run a mirror.** Serve verified objects at `<language-id>/<short-hash>` and
  `themes/<theme-id>/<short-hash>` and set
  `FERRIKI_ASSETS_BASE_URL` (or the `baseUrl` asset option) to its root. The exact hashes are
  recorded in `node_modules/@ferriki/core/assets/standard/release-manifest.json`.

Privacy: a default install contacts `assets.ferriki.dev` the first time a
language or theme is used, sending an ordinary HTTPS request for that file.
Its `User-Agent` names the Ferriki version: `ferriki/<version> (node)` from
the npm package, `ferriki/<version>` from the Rust crate.
Set `FERRIKI_ASSETS_REMOTE=0`, or use a mirror, to avoid it. The
[privacy notice](https://ferriki.dev/privacy/) has the details.
