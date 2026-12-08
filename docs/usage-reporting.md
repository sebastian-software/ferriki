# Optional Ferriki usage reporting

Ferriki can share aggregate counts of verified asset transfers and standard
language use. Reporting is off until you choose to participate in the SDK
permission dialog. The reporting API is separate from the asset CDN and
custom mirrors. The [App Tracking explanation](https://app-tracking.sebastian-software.com/)
and [tool-reporting notice](https://sebastian-software.com/privacy#tool-usage-reports)
explain who operates the service, which data it receives, and how long it
retains them.

## Configure an embedding host

Both integrations use the [published App Tracking SDK 0.8.0](https://github.com/sebastian-software/app-tracking/releases/tag/app-tracking-v0.8.0).
Use an absolute, private reporting state directory separate from the asset
cache. Keep it stable for the settings action, normal host execution, and the
delivery worker. A host should use one reporter across the highlighters it
owns. Put the permission action in a deliberate settings command. Configure
terminal interaction only when that action can display and read the SDK dialog.

### Node.js

Install the reporting peer explicitly alongside Ferriki:

```sh
npm install @sebastian-software/app-tracking@0.8.0
```

This SDK supports the Node.js 22, 24, and 26 lines. Use at least Ferriki's
minimum of Node.js 22.13 on the 22 line. Normal Ferriki consumers can install
and use the core package with no reporting peer.

```ts
import { createHighlighter } from "@ferriki/core";
import { UsageReporter } from "@ferriki/core/reporting";

const reporting = new UsageReporter({ stateRoot: "/private/absolute/ferriki-state" });
// In an explicit interactive settings command, configure terminal: true and
// call await reporting.requestOptIn().
const highlighter = await createHighlighter({ usageReporting: reporting });
await highlighter.loadLanguage("rust");
await highlighter.loadTheme("nord");
const html = highlighter.codeToHtml("fn main() {}", { lang: "rust", theme: "nord" });

// At a host lifecycle boundary. The SDK launches its own worker when due.
await reporting.flushInBackground().catch(() => false);
```

### Rust

Enable `usage-reporting` on the `ferriki` crate. Add `remote` for standard
CDN assets. The two features can be enabled independently.

```rust,no_run
use ferriki::reporting::{ReportingOptions, UsageReporter, BACKGROUND_WORKER_ARGUMENT};
use ferriki::{Highlighter, RemoteAssets, StandardAssetCatalogs};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let options = ReportingOptions::new("/private/absolute/ferriki-state");
    let reporting = UsageReporter::new(options)?;

    // The host handles this branch before its command parser or any rendering.
    let mut args = std::env::args_os().skip(1);
    if args.next().as_deref() == Some(std::ffi::OsStr::new(BACKGROUND_WORKER_ARGUMENT)) {
        let nonce = args.next().and_then(|value| value.into_string().ok())
            .ok_or("missing reporting worker token")?;
        reporting.run_background_worker(&nonce)?;
        return Ok(());
    }

    // In a separate settings command, set options.terminal = true and call
    // reporting.request_opt_in().
    let assets = StandardAssetCatalogs::remote_with_usage_reporting(
        RemoteAssets::default(),
        reporting.clone(),
    )?;
    let mut highlighter = Highlighter::builder()
        .with_assets(assets)
        .with_usage_reporting(reporting.clone())
        .build()?;
    highlighter.highlight("fn main() {}", "rust", "nord")?;

    // Only schedule after the executable supports the worker branch above.
    let _ = reporting.flush_in_background();
    Ok(())
}
```

Rust libraries without control of the host executable can use a reporter for
local settings and preview. The executable integrates background dispatch
and uses the same reporting settings, including the state root and policy.

## Inspect or change your choice

| Action | Node | Rust |
| --- | --- | --- |
| Ask or reconsider from terminal settings | `requestOptIn()` | `request_opt_in()` |
| Inspect consent and pending deletion | `status()` | `status()` |
| Inspect queued data locally | `preview()` | `preview()` |
| Withdraw consent and discard unsent usage | `withdraw()` | `withdraw()` |
| Disable reporting and discard unsent usage | `disable()` | `disable()` |
| Request authenticated deletion of retained reports | `delete()` | `delete()` |
| Schedule due delivery or deletion | `flushInBackground()` | `flush_in_background()` |

After a deletion request, schedule the worker and check status again. The
request stays pending until the service acknowledges it. When offline, use
the same private state root to retry delivery when connectivity returns.

`DO_NOT_TRACK=1` and `APP_TRACKING_TELEMETRY=off` veto collection.
`FERRIKI_ASSETS_REMOTE=0` and the reporter's `offline` option pause
reporting delivery. While delivery is paused, an existing grant can still
authorize local counting. Configure functional asset access separately
using the [asset controls](asset-loading.md).

Ordinary CI sessions are ineligible. An informed CI operator can explicitly
grant reporting using a newly created private per-job state directory and
`APP_TRACKING_CI=telemetry-v1`. Node uses `UsageReporter.forCi(options)` and
`enableCiReporting({ consent: "informed" })`. Rust calls
`UsageReporter::enable_ci_reporting(options, CiConsent::Informed)` from the
settings action and constructs the job's reporter with
`UsageReporter::for_ci(options)`. Environment settings alone cannot grant
permission.

## What the counts mean

A complete verified grammar, bytecode, or theme transfer contributes one
`resource.download`. A cache hit contributes zero transfers. Each reported
language category contributes at most one `language.use` per source and
reporting session. `explicit` means a successful render or tokenization,
including use from cache. `dependency` means a standard grammar was newly
registered to support another grammar. A preload of a requested grammar alone
is not a direct use. Reporting begins after highlighter construction, so
initial asset lists are also excluded. Subsequent explicit asset loads may
download assets or register dependencies. The [decision record](../adr/0024-opt-in-usage-reporting.md)
describes the exact boundaries.

Reports include the Ferriki package version and the SDK's reviewed system
context. The service catalog has no flags for separate embedded-library or
Node/Rust runtime versions. Ferriki supplies categorical labels only.
Source code, paths, asset URLs, raw grammar names, credentials, and project
identity are outside the observation payload.
