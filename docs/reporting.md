# Optional Ferriki usage reports

Ferriki uses the published [app-tracking 0.13.0 release](https://github.com/sebastian-software/app-tracking/releases/tag/app-tracking-v0.13.0)
for [Rust](https://crates.io/crates/app-tracking/0.13.0) and
[Node](https://www.npmjs.com/package/@sebastian-software/app-tracking/v/0.13.0).
See the [public explanation](https://app-tracking.sebastian-software.com/)
and [official tool-reporting notice](https://sebastian-software.com/privacy#tool-usage-reports).

Reporting is off by default. Importing Ferriki, opening a session and creating
an empty highlighter never ask for permission or send a report. A host must
attach a session and the user must opt in through the SDK. A refusal leaves
downloads and highlighting available. Ferriki does not run update checks,
derive a machine identifier or enable monthly history, profile linking or
public totals.

## What counts

The [registered catalog](https://github.com/sebastian-software/app-tracking/blob/app-tracking-v0.13.0/contracts/event-catalog.json)
defines two metrics. The session is one Reporting object, which a host can share
across highlighters. Rust clones share the same session.

| Observation | Counting unit |
| --- | --- |
| `resource.download` | One completed transfer after size and SHA-256 verification, before cache publication. Each grammar, bytecode sidecar or theme counts independently. A shared Node transfer belongs to the initiating session. |
| `language.use` with `source=explicit` | Once per language category per session after successful public highlighting, including cache hits. Loading or prefetching alone does not count. |
| `language.use` with `source=dependency` | Once per language category per session when a standard grammar is newly registered as a dependency. A later direct highlight can count separately. |

Retries, partial responses, failed verification and cache hits contribute no
transfer. Aliases resolve to standard IDs. The SDK maps uncatalogued standard
languages to one `other` bucket. Custom registrations and plain text are excluded.
The report gives the Ferriki package version. Separate Rust compiler, Node,
host application and grammar versions are unavailable in these metrics.
The SDK can include OS/version, executable architecture, CPU family and Linux
distribution/kernel where available. Ferriki supplies no project directory or
repository URL. Reports use the SDK's random tool-scoped identity. Source text,
asset paths, URLs and access tokens are never dimensions.

## Host integration

Use one session per application run. Keep settings actions separate from normal
work. If session setup fails, construct the highlighter without it.

```js
import { createHighlighter, createReporting } from "@ferriki/core";

const reporting = await createReporting().catch(() => undefined);
const highlighter = await createHighlighter({
  reporting, langs: ["ts"], themes: ["nord"],
});
try {
  highlighter.codeToHtml("let x = 1", { lang: "ts", theme: "nord" });
} finally {
  highlighter.dispose();
  await reporting?.flushInBackground().catch(() => {});
}
```

Rust requires the optional `remote` feature. The SDK launches the host executable
as its worker. Dispatch the worker before normal argument handling, using the
same environment, session configuration and CI context. Never start the normal
workload in a worker process.

```rust
use ferriki::{Highlighter, RemoteAssets, Reporting, StandardAssetCatalogs};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let reporting = Reporting::new(false).ok();
    let mut args = std::env::args_os().skip(1);
    if args.next().as_deref() == Some(std::ffi::OsStr::new(Reporting::WORKER_ARGUMENT)) {
        if let (Some(session), Some(nonce)) = (&reporting, args.next()) {
            if let Some(nonce) = nonce.to_str() {
                let _ = session.run_background_worker(nonce);
            }
        }
        return Ok(());
    }
    let settings = RemoteAssets::default();
    let assets = match &reporting {
        Some(session) => StandardAssetCatalogs::remote_with_reporting(settings, session)?,
        None => StandardAssetCatalogs::remote(settings)?,
    };
    let mut highlighter = Highlighter::builder().with_assets(assets).build()?;
    highlighter.highlight("let x = 1", "ts", "nord")?;
    if let Some(session) = reporting {
        let _ = session.flush_in_background();
    }
    Ok(())
}
```

## Settings and deletion

| Host action | Node (await each call) | Rust |
| --- | --- | --- |
| Ask in interactive settings | `requestPermission()` | `request_permission()` |
| Inspect effective consent and queue | `status()` | `status()` |
| Inspect pending data without credentials | `preview()` | `preview()` |
| Disable and discard queued observations | `setDisabled(true)` | `set_disabled(true)` |
| Withdraw consent | `withdraw()` | `withdraw()` |
| Queue authenticated deletion | `delete()` | `delete()` |
| Schedule background delivery | `flushInBackground()` | `flush_in_background()` |

After deletion, schedule delivery and inspect `deletionPending` (Rust
`deletion_pending`) on a later settings visit. A successful handoff only starts
the worker. Keep the state directory until pending clears. If the worker holds
the state lock, retry inspection later. The SDK uses separate Node and Rust
state, so manage each runtime where enabled.

`DO_NOT_TRACK=1` vetoes collection. `FERRIKI_ASSETS_REMOTE=0` makes new
reporting sessions offline. Use `createReporting({ offline: true })` or
`Reporting::new(true)` when the host turns off remote access programmatically.
Previously authorized local counting can continue offline. Delivery and
deletion wait for an online session. An offline catalog ignores an online
session. Policies are read when opening a session.

CI cannot inherit personal consent. It needs `APP_TRACKING_CI=telemetry-v1`,
an existing private directory for that job, and an independent informed
operator decision. Open it with `createReporting({ ciStateDir })` or
`Reporting::for_ci(false, directory)` and call `enableCiAfterConsent()` or
`enable_ci_after_consent()` only after that decision. Never infer permission
from a checked-in setting.
