# Ferriki from Rust

Use Ferriki from Rust to highlight code and render HTML. The `ferriki` crate is
synchronous and reusable, with no Node.js or N-API dependency.

## Highlight your first snippet

Create a binary crate, add Ferriki with remote assets enabled, and save the program
below as `src/main.rs`:

```sh
cargo new ferriki-demo
cd ferriki-demo
cargo add ferriki --features remote
```

The `remote` feature is off by default; the dependency command opts into its HTTP
support. Ferriki compiles the standard catalog and release manifests into the crate.
When the program first loads a language or theme, missing payloads download from the
release-pinned asset service. Ferriki checks each payload's size and SHA-256 against
the release manifest before it enters the local cache.

```rust
use ferriki::{Highlighter, RemoteAssets, RenderOptions, StandardAssetCatalogs, render_html};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let assets = StandardAssetCatalogs::remote(RemoteAssets::default())?;
    let mut highlighter = Highlighter::builder()
        .with_assets(assets)
        .load_languages(["rust"])
        .load_themes(["github-dark"])
        .build()?;

    let tokens = highlighter.highlight(
        "fn main() { println!(\"Hello, Ferriki!\"); }",
        "rust",
        "github-dark",
    )?;
    let html = render_html(&tokens, &RenderOptions::default());
    println!("{html}");
    Ok(())
}
```

Run it with `cargo run`. It prints a complete `<pre><code>` HTML block with inline
theme styles. The standard payloads are requested only when their language or theme is
loaded; later runs reuse the digest-addressed cache.

For a broader Rust highlighter comparison, see [Ferriki and syntect](https://ferriki.dev/guide/ferriki-and-syntect).
It covers grammar and theme inputs, assets, language detection, output, and the limits
of the current timing evidence.

## Run offline

After a run has populated the cache, disable downloads to use cached payloads only:

```sh
FERRIKI_ASSETS_REMOTE=0 cargo run
```

If you set `FERRIKI_CACHE_DIR` for the online run, set it to the same directory here.
With downloads disabled, a missing payload returns `AssetUnavailable`.
`FERRIKI_ASSETS_BASE_URL` points at a mirror. The `remote` feature is unavailable on
wasm32; use explicit asset provisioning there or when a deployment must start offline.

For deployments that provision assets from the start, use a release-matched directory
or embed selected payloads in the application. The filename-based
`StandardAssetCatalogs::load_from_root` and `StandardAssetCatalogs::from_embedded`
constructors validate asset formats but do not verify release digests. To keep
release-level integrity checks with provisioned offline assets, use
`StandardAssetCatalogs::from_release_manifest` with a digest-addressed
`DirectoryAssetSource` or `EmbeddedAssetSource`; the verified-source details are
below.

## Optional reporting

With the `remote` feature, `StandardAssetCatalogs::remote_with_reporting`
accepts an explicit `Reporting` session. See [usage reports](reporting.md)
for worker dispatch, counting units and settings.

## Local asset catalogs

Use these constructors when the application supplies standard assets directly. The
assets must come from the same Ferriki release as the crate:

```text
assets/standard/
  languages/manifest.fkindex
  languages/*.fkgram
  themes/manifest.fkindex
  themes/*.fktheme
```

No `node/ferriki` directory is required. `StandardAssetCatalogs::load_from_root` reads
the two manifests at construction time. Grammar and theme payloads are decoded only
on first use, then cached by the catalogs and the highlighter. You can inspect
available standard IDs without decoding any payloads using
`StandardAssetCatalogs::language_ids`, `StandardAssetCatalogs::theme_ids`, and
`StandardAssetCatalogs::resolve_language` (which resolves canonical IDs, aliases,
and scope names).
`StandardAssetCatalogs::from_embedded` accepts the same two manifests and maps from
asset filenames to `Cow<'static, [u8]>` for applications using
`Cow::Borrowed(include_bytes!(...))`. Borrowed payloads are not copied at construction.
The manifests contain aliases, embedded-language references, and injection metadata in
both modes. Missing payloads and incompatible format versions are typed errors. The
binary format is versioned but remains an internal format; keep assets and the Rust
crate from the same Ferriki release.

```toml
[dependencies]
# Use the version of the matching Ferriki release; crates and npm share it.
ferriki = "<version>"
```

The checked-in, compiled [`rust_consumer` example](../examples/rust_consumer.rs) runs
with `cargo run -p ferriki --example rust_consumer -- assets/standard`. The public
[`Highlighter` API](../src/highlighter.rs) also carries a compiling Rustdoc example.

```rust
use std::path::Path;
use ferriki::{Highlighter, RenderOptions, StandardAssetCatalogs, render_html_lines};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let assets = StandardAssetCatalogs::load_from_root(Path::new("assets/standard"))?;
    let mut highlighter = Highlighter::builder()
        .with_assets(assets)
        .load_languages(["rust", "typescript"])
        .load_themes(["nord"])
        .build()?;
    let tokens = highlighter.highlight("fn main() {}", "rust", "nord")?;
    let line_html = render_html_lines(&tokens, &RenderOptions::default());
    assert_eq!(line_html.len(), 1);
    Ok(())
}
```

For a CMS worker or site build, keep one highlighter and the default prefilter.
For fine-grained control over regex acceleration, call
`HighlighterBuilder::with_regex_mode` with a `RegexMode` (`Prepared` by default,
`Eager`, `Auto`, or `Off`). For a short-lived process, pass `RegexMode::Off` or
the shorthand `.with_regex_prefilter(false)` to prevent regex prefilter
construction (the last regex policy setter wins). With the default `RegexMode::Prepared`,
standard prepared assets use Eager for static scanner groups from first use. Source-only
and captured dynamic scanners retain Auto, whose warm-up counts scanner searches
rather than highlighted documents.
This is a creation-time choice for every grammar, including embedded languages
and injections, and does not change matching or colors. Direct TextMate consumers
can set `GrammarConfiguration::with_regex_mode` or
`GrammarConfiguration::with_regex_prefilter(false)` when first compiling
a grammar.

The [Blacksmith measurements](benchmarks/blacksmith/2026-10-16-sharded/README.md),
which predate prepared Eager assets,
recorded faster repeated work with the prefilter enabled and shorter full-corpus
first use with it disabled. Those measurements exercise the Node HTML path;
they are not Rust API speedup factors or isolated-snippet latency promises.

Builder loads are eager. Unlisted standard grammars and themes remain lazy and
can be loaded on the same highlighter later. A highlighter is intended for reuse
across blocks and documents. Its `&mut self` methods make registry and cache
mutation explicit. `StandardAssetCatalogs` can be moved to a worker thread,
but a built `Highlighter` is `!Send` because the TextMate registry uses `Rc`
state. Build one highlighter within each worker thread. A highlighter may
also be built without standard assets when only custom registrations are used.
Dropping it releases its registry and caches.

`highlight` returns typed themed tokens, one vector per source line, including
a final empty line after a trailing newline. Token offsets in this public Rust
API are UTF-8 byte positions in the full input. The existing Node facade keeps
UTF-16 offsets for JavaScript compatibility. `Highlighter::highlight_to_html`
highlights source directly into standalone escaped `<pre><code>` HTML, streaming
tokens directly into the output buffer without materializing an intermediate
token tree in `StyleMode::Inline`. When you already hold a `HighlightTokensResult`,
`render_html` creates Ferriki's standalone `<pre><code>` output, `render_html_lines`
creates escaped, balanced inner HTML per line without code-block or line wrappers,
`render_html_with_css` produces an `HtmlWithCss { html, css }` pair for class-based
styling, and `render_hast` produces a `serde_json::Value` HAST tree (in
`StyleMode::Classes`, it extracts styles to class attributes on the tree without
returning a stylesheet).
`Highlighter::highlight_html_lines` returns a `HighlightedLines` value with
line HTML, foreground, background, and theme name. In `StyleMode::Inline`, it
takes the direct streaming route when only HTML is needed and skips token offset
conversion (class mode tokenizes first and then renders line HTML). The output is trusted
only as generated by Ferriki; do not concatenate unescaped metadata into it.

### Named multi-theme tokens

`Highlighter::highlight_with_themes` uses the same registered languages,
themes, and lazy asset cache as `highlight`. Each input pair names a variant
and its registered theme:

```rust
let result = highlighter.highlight_with_themes(
    "let value = \"😀\";\n",
    "rust",
    &[("light", "github-light-default"), ("dark", "nord")],
)?;
for token in &result.tokens[0] {
    let light = &token.variants["light"];
    let dark = &token.variants["dark"];
    // token.offset is a UTF-8 byte position; color and font_style are owned.
    println!("{}: {:?} / {:?}", token.content, light.color, dark.color);
}
```

`HighlightTokensWithThemesResult` and its token (`HighlightThemeToken`), style
(`HighlightThemeTokenStyle`), and metadata (`HighlightThemeMetadata`) types are
public, non-exhaustive owned records. Tokens align at the union of all theme
boundaries, so a theme that merges adjacent equal styles cannot discard
another theme's boundary. Each line excludes its line ending; empty input and
trailing empty lines are preserved. Offsets remain UTF-8 byte positions in the
full input, including CRLF line endings. Theme metadata preserves request
order; its `color` field is the caller's variant key, while `name` identifies
the registered theme. `variants` maps those keys to colors and typed `FontStyle`
bits in lexical key order. The serde shape uses `fontStyle` as integer bits.

`highlight_with_themes_and_options` accepts `TokenizeOptions` for the same
limits, token types, scopes, and retained grammar boundaries as the single-theme
method. Optional token types and scope paths come from the first requested
theme. At least one theme and non-empty, unique variant names are required;
invalid selections return `ErrorKind::Theme`. Missing themes, languages, and
assets retain their existing error categories. Multiple variant names may
refer to the same registered theme.

For custom grammars, parse JSON or XML property-list (`.tmLanguage`/`.plist`)
sources with `parse_raw_grammar` (returning `Result<RawGrammar, ParseRawGrammarError>`;
only `.json` filenames use the JSON reader, matching vscode-textmate), then pass
`LanguageRegistration::new(id, grammar)` (with optional `with_aliases` and
`with_injections`) to `register_language`, or pass Ferriki's JSON format to
`register_language_json`. For custom themes, use `ThemeData` (produced by
`parse_theme_data` or `ThemeData::new`), or `register_theme_json`.
`Error::kind()` distinguishes asset I/O, incompatible assets, invalid custom
registrations, unknown languages/themes, tokenization, theme, and internal
failures. `TokenizeOptions` exposes the same resource limits as the Node core.
An overlong line is returned as a plain token, matching the Node behavior;
tokenizer failures use `ErrorKind::Tokenization`.

### Backtracking diagnostics

After tokenizing input with a language, call `Highlighter::backtracking_warnings(language)`
to inspect advisory regex findings discovered by scanners compiled so far. It
returns `Result<Option<Vec<BacktrackingWarning>>>` (`Ok(None)` when the language
is not registered). Each `BacktrackingWarning` reports the `grammar_scope_name`,
`rule`, optional `rule_location`, source `pattern`, `BacktrackingRisk`
(`NestedQuantifier` or `OverlappingAlternation`), and diagnostic `message`.
Because TextMate scanners compile lazily as input reaches rules, an empty list
reflects only the scanners built so far and is not a complete static grammar lint.

`ferriki-textmate::Grammar` can serialize a returned `Arc<StateStack>` with
`serialize_state_stack(Some(&stack))` and restore it with
`deserialize_state_stack(&json)`. The versioned JSON carries the compiled
grammar fingerprint and scope/rule frames, not the full input or theme
attributes. Dynamic backreferences and captured scope names can retain the
matched fragments needed to resume; the receiving grammar reapplies its current
theme. Pass `None` to serialize the initial root stack. Snapshots are limited
to 1 MiB, 2,048 frames, 4,096 scope frames, and 64 KiB per dynamic pattern;
backreference and rule-relationship validation also has a cumulative work
limit of 100,000 steps. Restoration rejects malformed snapshots or a different grammar.
The grammar, embedded grammar sources, and ordered contributed-injection list
must match in the receiving process. Source-location metadata does not affect
the fingerprint.

Options and most output records are non-exhaustive so later releases can add fields
(`HtmlWithCss` is exhaustive, with fixed `html` and `css` fields).
Construct `TokenizeOptions` and `RenderOptions` with `Default` and their
`with_*` methods; inspect output records without exhaustive destructuring.
The same rule holds across the three crates: input structs that callers build
(`RawTheme`, `RawThemeSetting`, `RawThemeStyle`, `GrammarConfiguration`) come
with `Default` and `with_*` setters (while `RawThemeScope` is constructed via
`RawThemeScope::String` or `RawThemeScope::Array` and passed to
`RawThemeSetting::with_scope`),
and result types expose public fields for reading. `ErrorKind` is non-exhaustive, so a `match`
needs a wildcard arm; comparing with `==` needs none. None of this affects the N-API boundary, which
exchanges JSON.
Tokenization defaults to a 500 ms per-line limit, unlimited line length (`0`),
and no token type or scope metadata. Rendering merges whitespace by default,
does not merge other adjacent styles, emits theme colors, and sets `tabindex="0"`.
`HighlightToken::font_style` is a `FontStyle` bit set and `token_type` a
`StandardTokenType`. `color` is `None` only for tokens without theme styling,
such as plain-text input; themed tokens always carry a color.

Tokens serialize with camelCase fields and `fg`/`bg` on the enclosing result.
`fontStyle` serializes as its integer bits (`FontStyle::NOT_SET` is `-1`), and
`type` as the numeric token type (`0` other, `1` comment, `2` string, `3`
regex). Absent optional fields are omitted. Rust offsets remain UTF-8 bytes
even when serialized; only the N-API host converts its results to the
JavaScript UTF-16 contract. For example:

```json
{ "content": "fn", "offset": 0, "color": "#81A1C1", "fontStyle": 3, "type": 1 }
```

`Error` owns a category, message, and optional source error. It deliberately
does not promise `Clone` or `Eq`; compare `kind()` for fallback decisions and
use `std::error::Error::source()` for diagnostics. Tokenizer regex errors and
asset codec errors have crate-owned types, so their public signatures do not
commit consumers to the error representations of ferroni or the asset codec.
`ferriki-core` is the private N-API host and uses the same grammar, theme, tokenizer,
and renderer implementation. `ferriki::__private` is its semver-exempt bridge,
including the UTF-16 highlighter and multi-theme records. Applications use
`Highlighter`. The internal bridge also contains the decoration policy used by Node's
HTML pipeline: typed ranges, edit plans, and the declarative Node renderer.
While `render_hast` is a public JSON HAST helper, the internal bridge does not
introduce a stable Rust decoration or typed HAST AST API; Rust rendering
consumers own their wrappers and annotations. The boundary is recorded in
[ADR 0008](../adr/0008-transformers-and-decorations-stay-in-js.md).

## Verified asset sources

`StandardAssetCatalogs::from_source` accepts the two binary manifests, trusted
release metadata, and an `AssetSource`. Metadata maps `languages/<asset_file>`
and `themes/<asset_file>` to `AssetMetadata::new(digest, byte_size, format_version)`.
Parse release digests with `str::parse::<AssetDigest>()`. Computing a digest
from downloaded bytes is not a substitute for a trusted release digest.

`DirectoryAssetSource` reads files named by their SHA-256 digest;
`EmbeddedAssetSource` borrows or owns a map from digests to payload bytes.
Custom sources implement `AssetSource::read`. Sources must be `Send + Sync`;
catalog construction validates metadata without reading any payload. On first
load, the catalog checks size and SHA-256 before decoding, then validates the
decoded format version. Only valid, decoded payloads enter the catalog cache.
Repeated highlighting with explicitly loaded languages and themes does not
read the source again.

`AssetIntegrity` identifies a digest or size mismatch, `AssetFormat` identifies
invalid metadata or an incompatible binary format, and `AssetUnavailable`
identifies a missing offline payload. Other filesystem failures use `AssetIo`.
The original directory and filename-based embedded constructors remain
available for trusted application-owned assets; they validate binary formats
but do not have release digests to verify.

`StandardAssetCatalogs::from_release_manifest` takes the same manifests plus a
parsed `ReleaseManifest` (`assets/standard/release-manifest.json`, whose entries
are `ReleaseAsset` records with optional `DecodedAsset` metadata for prepared
sidecars) instead of hand-built metadata. A `FORMAT_VERSION` change requires
matching assets; it is not a promise of backward-compatible binary decoding.

## Remote assets

The optional `remote` feature loads the standard payloads from the
release-pinned CDN of [ADR 0013](../adr/0013-cdn-loaded-standard-assets.md):

```toml
ferriki = { version = "<version>", features = ["remote"] }
```

```rust
use ferriki::{Highlighter, RemoteAssets, StandardAssetCatalogs};

let mut highlighter = Highlighter::builder()
    .with_assets(StandardAssetCatalogs::remote(RemoteAssets::default())?)
    .load_languages(["rust"])
    .load_themes(["nord"])
    .build()?;
```

- The crate compiles in both catalog manifests and the release manifest, so
  resolution, aliases and error messages work offline. Payloads are fetched
  on first load from `<base_url>/<language-id>/<short-hash>` or
  `<base_url>/themes/<theme-id>/<short-hash>`, verified
  against the release manifest, and cached as one file per SHA-256 digest.
  Later loads, and later releases with unchanged payloads, read the cache.
- Settings left unset in `RemoteAssets` fall back to `FERRIKI_ASSETS_REMOTE`
  (`0` or `false` turns downloads off), `FERRIKI_ASSETS_BASE_URL`
  (`DEFAULT_ASSETS_BASE_URL`, `https://assets.ferriki.dev`) and `FERRIKI_CACHE_DIR`
  (the platform cache directory plus `ferriki`), the same variables the Node package uses.
- Content-addressed catalogs work from crates.io, Git, and path dependencies
  without a release commit. `RemoteAssets::with_commit` remains available for
  legacy commit-based catalogs on custom mirrors. The public CDN
  [retired those paths](./migrations/legacy-cdn.md) on October 16, 2026.
- Errors: `AssetDownload` for an unreachable mirror or a non-200 response,
  `AssetIntegrity` for bytes that do not match the release manifest (never
  cached), and `AssetUnavailable` for a cache miss with downloads turned off.
- Transient connection/response-stream failures and HTTP 408/429/5xx use at most
  three attempts with 250/500 ms backoff inside one 60-second network deadline.
  `Retry-After` pauses of at most five seconds are honored; longer pauses fail
  rather than retrying early. Permanent HTTP, certificate and integrity errors
  fail directly, matching the [Node policy](./asset-loading.md).
- Offline use: point `FERRIKI_ASSETS_BASE_URL` at a mirror with the immutable
  language/theme hash paths, run once online to populate the cache
  and reuse it, or use `DirectoryAssetSource`/`EmbeddedAssetSource` over a
  materialized local catalog. There is no bundled-catalog crate.
- For public CDN and mirror downloads, app-tracking uses blocking `ureq`
  with rustls and the operating system's trust store. It honors `HTTPS_PROXY`.
  Mirrors must serve the original bytes with identity encoding. The feature is not available on
  wasm32. [`examples/remote_assets.rs`](../examples/remote_assets.rs) runs it
  end to end.

## Ferromark adapter contract

Ferriki owns grammar resolution, tokenization, theme application, and escaping
of highlighted code. Ferromark owns Markdown parsing, the `<pre><code>` and
line wrappers, fence metadata, titles, line numbers, annotations, and fallback.
That annotation path includes Ferromark's own VitePress-style focus, highlight,
and diff line behavior. The Node Shiki code-comment transformers described in
[code example authoring](./code-example-authoring.md) do not run in the Rust
adapter. Word-level styles, copy controls, and collapsible supporting blocks
remain renderer or page concerns.
Ferromark's opt-in `HtmlRenderHooks::highlight_code_block` passes the
displayed code, normalized optional language, original info field,
and raw fence metadata separately. The adapter should pass only `code` and
`language` to Ferriki. It must leave metadata in Ferromark's escaped wrapper.

```rust
use ferriki::{Highlighter, RenderOptions};
use ferromark::{CodeHighlightInput, HighlightedCodeBlock, HtmlRenderHooks};

struct FerrikiHook<'a> {
    highlighter: &'a mut Highlighter,
    theme: &'a str,
}

impl HtmlRenderHooks for FerrikiHook<'_> {
    fn highlight_code_block(
        &mut self,
        input: CodeHighlightInput<'_>,
    ) -> Option<HighlightedCodeBlock> {
        let language = input.language?.to_ascii_lowercase();
        let highlighted = self.highlighter
            .highlight_html_lines(input.code, &language, self.theme, &RenderOptions::default())
            .ok()?;
        Some(HighlightedCodeBlock::new(highlighted.lines)
            .with_colors(highlighted.foreground, highlighted.background))
    }
}
```

The adapter lowercases language IDs so common fence spellings such as `Rust`
resolve to the bundled grammar. Returning `None` makes Ferromark render escaped plain code. This policy treats
indented and language-less fenced blocks the same way, and safely handles
unknown languages or asset failures. An application can record non-language
errors before returning `None`. `render_html_lines` matches Ferromark's
normalized line count. Ferromark checks that count again before inserting the
fragments. The default Ferromark renderer has no Ferriki dependency or hook
dispatch cost; consumers opt into the hook path.

Ferromark escapes the theme colors in its `<pre>` style attribute. The
foreground and background belong to the block wrapper; Ferriki's per-token
HTML contains only token-level styles.

The contract is exercised in the Ferriki Rust tests for token offsets, escaped
line fragments, trailing lines, and typed fallback errors. Ferromark's hook
tests cover both fenced and indented blocks and wrapper metadata.

Ferromark's optional `ferriki` feature ships this integration as
`FerrikiHighlightHooks` for its HTML renderer and `FerrikiJsxHooks` for its
JSX and MDX renderer, and its Node `JsxCompiler` highlights fences with
Ferriki inside Ferromark's native addon. The feature carries its own Ferriki
version requirement and re-exports that crate as `ferromark::ferriki`; build
the highlighter from the re-export to keep one Ferriki version in the
dependency graph, or use the custom hook above with the Ferriki version you
depend on. See Ferromark's
[native code highlighting guide](https://github.com/sebastian-software/ferromark/blob/main/docs/native-code-highlighting.md).
Ferriki itself does not depend on Ferromark.

## Publishing

The publishable crates are `ferriki-textmate`, `ferriki-asset-gen`, and
`ferriki` (the repository's root package). They share one version with the
`@ferriki/core` npm package and are released by the same Release Please pull request:
merging it tags `v<version>`, and `publish.yml` publishes npm and the three
crates from that release, in dependency order, through crates.io Trusted
Publishing. The `ferriki-core` N-API host remains unpublished. The binary
asset format version links the runtime to its asset bundle.

`rust-version` in the workspace `Cargo.toml` is the MSRV of all three crates.
It follows the Ferramenta family policy of staying within the four latest
stable Rust releases, so a minor release may raise it; raising it is not
treated as a breaking change. See
[ADR 0012](../adr/0012-publishable-rust-highlighter.md) and the
[release checklist](release-checklist.md).

## Class-based output

`Highlighter::highlight_html_with_css` returns `Result<HtmlWithCss>` and the
free function `render_html_with_css` returns `HtmlWithCss` directly, providing
nested scope classes (`html`) and the stylesheet (`css`) resolved from an
unchanged theme. For token-level rendering, enable
`TokenizeOptions::with_preserve_scope_boundaries(true)` and select
`RenderOptions::with_style_mode(StyleMode::Classes)`.
See [Class-based highlighting](class-highlighting.md) for examples and the class contract.
