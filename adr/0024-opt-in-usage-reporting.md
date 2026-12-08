# ADR 0024: Explicit Usage Reporting for Rust and Node Hosts

## Status

Accepted

Last updated: 2026-12-08

## Context

An asset request measures transport. A dependency may load without a direct
render, a warm cache can serve many renders, and a CI job may repeatedly fetch
the same files. [Issue #324](https://github.com/sebastian-software/ferriki/issues/324)
defines separate observations and requires a separate, consent-gated endpoint.

## Decision

Rust's optional `usage-reporting` feature and Node's
`@ferriki/core/reporting` entry use App Tracking 0.8.0. Hosts explicitly attach a
reporter and use the SDK settings dialog and delivery worker. Merely importing
Ferriki or constructing a reporter performs no reporting I/O. Highlighter
construction, including eager asset loads, is also passive for reporting.
The caller owns the private state root and the lifecycle that schedules due delivery.

| Observation | Unit |
| --- | --- |
| `resource.download` | One successful, size- and SHA-256-verified transfer through publication to the functional cache; classify by grammar, bytecode, or theme. A shared concurrent Node flight has one owner. Cache reads, intermediate retry attempts, cancellation, and failed integrity checks contribute zero. |
| `language.use` with `source=explicit` | First successful render or tokenization per registered language category and reporting session. Warm cache reads can precede this observation. |
| `language.use` with `source=dependency` | First registration per language category and reporting session that occurs as a standard grammar's dependency during an observed load, distinct from directly loading or rendering that language. |

The SDK catalog owns all allowed dimensions. Map catalog aliases to their
canonical language, group remaining standard grammars into `other`, and keep
custom names and plain text out of the report. One session is a reporter
instance shared with its highlighters. Rust clones share the session. A change
through the reporter's consent controls resets its session deduplication.

The SDK owns report identity, consent, queue, system context, review, and
authenticated deletion. Ferriki supplies the Ferriki package version, and
uses the SDK's full system context. Runtime and embedding host versions are
unavailable in this contract. Ferriki leaves project identity and additional
permissions unconfigured. Asset hosts receive the functional requests defined
in [ADR 0013](0013-cdn-loaded-standard-assets.md).

## Consequences

The application can render and fetch assets with no reporting dependency or
consent. A reporting state or endpoint failure does not invalidate a verified
asset or a successful render. Hosts can inspect the local queue and schedule
delivery separately from rendering.

The transport migration in #324 requires an SDK release that exposes transient
HTTP status, `Retry-After`, transient stream failures, and compatible asset
request identity, mirrors, and TLS policy. App Tracking 0.8.0 collapses those
failure details. Ferriki observes its existing verified asset transports while
retaining the retry, mirror, cache, cancellation, and offline contracts.

See [usage reporting](../docs/usage-reporting.md) for host setup and controls.

## History

- 2026-12-08: Define consent, observation units, and the verified transfer
  boundary for both hosts.
