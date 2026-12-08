use std::collections::{BTreeMap, BTreeSet};
use std::path::PathBuf;
use std::sync::{Arc, Mutex};

use app_tracking::cli::policy_from_environment;
use app_tracking::client::{Client, Interaction, Recorded};
use app_tracking::telemetry::Policy;

pub use app_tracking::client::{BACKGROUND_WORKER_ARGUMENT, Error, PermissionOutcome, Status};

/// The separate App Tracking API origin. No reporting data goes to asset hosts.
pub const DEFAULT_ORIGIN: &str = "https://sebastian-app-tracking.b-cdn.net";
const REASON: &str = "Help prioritize Ferriki languages and asset support.\n\
    Reporting details: https://app-tracking.sebastian-software.com/\n\
    Privacy: https://sebastian-software.com/privacy#tool-usage-reports";

/// Reporting settings resolved by the embedding application.
#[derive(Clone, Debug)]
pub struct ReportingOptions {
    /// An absolute private state root, separate from the asset cache.
    pub state_root: PathBuf,
    /// Reporting API origin, independent of the mirror. Defaults to production.
    pub origin: String,
    /// Pause report delivery and keep authorized observations local.
    pub offline: bool,
    /// Whether an explicit settings action may open the SDK's terminal dialog.
    pub terminal: bool,
}

impl ReportingOptions {
    /// Use the production service with passive, noninteractive settings.
    pub fn new(state_root: impl Into<PathBuf>) -> Self {
        Self {
            state_root: state_root.into(),
            origin: DEFAULT_ORIGIN.into(),
            offline: false,
            terminal: false,
        }
    }
}

/// One reporting session. Clones share a bounded set of observed language categories.
///
/// Construction is passive. The SDK owns consent, private state and delivery.
/// Highlighters and remote catalogs may share this handle.
#[derive(Clone)]
pub struct UsageReporter(Arc<Session>);

struct Session {
    client: Client,
    seen: Mutex<BTreeSet<(&'static str, &'static str)>>,
}

impl std::fmt::Debug for UsageReporter {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formatter
            .debug_struct("UsageReporter")
            .finish_non_exhaustive()
    }
}

/// The operator explicitly accepted the disclosed CI reporting scope.
pub enum CiConsent {
    /// The CI operator has been informed and agreed.
    Informed,
}

impl UsageReporter {
    /// Configure an ordinary session. In CI this never collects or grants consent.
    pub fn new(options: ReportingOptions) -> Result<Self, Error> {
        Ok(Self::from_client(configured_client(options, false)?))
    }

    /// Configure a separate CI session using an existing private per-job directory.
    /// Requires CI and the SDK's explicit current CI consent revision.
    pub fn for_ci(options: ReportingOptions) -> Result<Self, Error> {
        Ok(Self::from_client(ci_client(options)?))
    }

    /// Save a separate CI grant. Call from an explicit settings action once per job.
    pub fn enable_ci_reporting(options: ReportingOptions, _: CiConsent) -> Result<Status, Error> {
        app_tracking::cli::CliClient::new(ci_client(options)?).enable_ci_reporting()
    }

    fn from_client(client: Client) -> Self {
        Self(Arc::new(Session {
            client,
            seen: Mutex::default(),
        }))
    }

    /// Invoke the SDK-owned dialog from a deliberate settings action.
    pub fn request_opt_in(&self) -> Result<PermissionOutcome, Error> {
        let outcome = self.0.client.request_opt_in_in_settings(REASON)?;
        if outcome != PermissionOutcome::Unavailable {
            self.reset_session();
        }
        Ok(outcome)
    }

    /// Inspect the local decision, queued reports and pending deletion.
    pub fn status(&self) -> Result<Status, Error> {
        self.0.client.status()
    }

    /// Preview local reports without their authentication credentials.
    pub fn preview(&self) -> Result<String, Error> {
        self.0.client.preview()
    }

    /// Withdraw consent and discard unsent usage.
    pub fn withdraw(&self) -> Result<(), Error> {
        self.0.client.set_opt_in(false)?;
        self.reset_session();
        Ok(())
    }

    /// Persist the reporting disable and discard unsent usage.
    pub fn disable(&self) -> Result<(), Error> {
        self.0.client.set_disabled(true)?;
        self.reset_session();
        Ok(())
    }

    /// Request authenticated deletion. Schedule delivery and inspect status for acknowledgement.
    pub fn delete(&self) -> Result<(), Error> {
        self.0.client.delete()?;
        self.reset_session();
        Ok(())
    }

    /// Schedule due uploads or pending deletion off the calling thread.
    ///
    /// The host executable must dispatch [the reserved argument](BACKGROUND_WORKER_ARGUMENT)
    /// before its ordinary startup using the same reporting settings.
    pub fn flush_in_background(&self) -> Result<bool, Error> {
        self.0.client.flush_in_background()
    }

    /// Handle the SDK's authenticated handoff from the host's worker entry point.
    pub fn run_background_worker(&self, nonce: &str) -> Result<bool, Error> {
        self.0.client.run_background_worker(nonce)
    }

    fn reset_session(&self) {
        if let Ok(mut seen) = self.0.seen.lock() {
            seen.clear();
        }
    }

    pub(crate) fn language(&self, id: &str, dependency: bool) {
        let source = if dependency { "dependency" } else { "explicit" };
        let category = match id {
            "rust" => "rust",
            "javascript" => "javascript",
            "typescript" => "typescript",
            "tsx" => "tsx",
            "json" => "json",
            "html" => "html",
            "css" => "css",
            "python" => "python",
            "go" => "go",
            "java" => "java",
            "c" => "c",
            "cpp" => "cpp",
            "bash" | "shellscript" => "bash",
            "yaml" => "yaml",
            "toml" => "toml",
            "markdown" => "markdown",
            _ => "other",
        };
        let Ok(mut seen) = self.0.seen.lock() else {
            return;
        };
        if !seen.contains(&(category, source))
            && matches!(
                self.0.client.record("language.use", || {
                    BTreeMap::from([
                        ("language".into(), category.into()),
                        ("source".into(), source.into()),
                    ])
                }),
                Ok(Recorded::Counted | Recorded::Suppressed | Recorded::CapacityReached)
            )
        {
            seen.insert((category, source));
        }
    }

    #[cfg(feature = "remote")]
    pub(crate) fn download(&self, path: &str) {
        let kind = match path.rsplit_once('.').map(|(_, extension)| extension) {
            Some("fkgram") => "grammar",
            Some("fkbc") => "bytecode",
            Some("fktheme") => "theme",
            _ => return,
        };
        let _ = self.0.client.record("resource.download", || {
            BTreeMap::from([("kind".into(), kind.into())])
        });
    }
}

fn configured_client(options: ReportingOptions, isolated_ci_state: bool) -> Result<Client, Error> {
    let policy = policy_from_environment(Policy {
        isolated_ci_state,
        offline: options.offline
            || std::env::var("FERRIKI_ASSETS_REMOTE").is_ok_and(|value| {
                let value = value.trim();
                value == "0" || value.eq_ignore_ascii_case("false")
            }),
        ..Policy::default()
    });
    let interaction = if options.terminal {
        Interaction::Terminal
    } else {
        Interaction::Never
    };
    Ok(Client::registered(
        &options.origin,
        options.state_root,
        "ferriki",
        env!("CARGO_PKG_VERSION"),
    )?
    .with_policy(policy)
    .with_interaction(interaction))
}

fn ci_client(mut options: ReportingOptions) -> Result<Client, Error> {
    let policy = policy_from_environment(Policy::default());
    if !policy.ci || policy.ci_revision.as_deref() != Some("telemetry-v1") {
        return Err(Error::Configuration);
    }
    let personal = app_tracking::cli::default_state_root("ferriki");
    options.state_root =
        app_tracking::cli::validate_ci_state_root(&options.state_root, personal.as_deref())?;
    configured_client(options, true)
}
