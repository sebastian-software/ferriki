use app_tracking::client::{CiConsent, Client, HostedOptions, Interaction};
use std::path::Path;
use std::sync::Arc;

const VERSION: &str = env!("CARGO_PKG_VERSION");
const PURPOSE: &str = "Help prioritize Ferriki languages by reporting verified transfers, languages highlighted and dependency grammars loaded.";

/// A passive, tool-scoped app-tracking session. Share one session across
/// highlighters. Only an explicit settings action may ask for permission.
#[derive(Clone, Debug)]
pub struct Reporting {
    client: Arc<Client>,
    pub(crate) offline: bool,
}

fn settings_error(error: app_tracking::client::Error) -> std::io::Error {
    std::io::Error::other(error)
}

impl Reporting {
    /// Argument a host must dispatch before parsing normal command-line arguments.
    pub const WORKER_ARGUMENT: &'static str = app_tracking::client::BACKGROUND_WORKER_ARGUMENT;

    /// Open the personal settings context. No prompt, identity or network request.
    /// Offline sessions can count locally after consent but cannot send data.
    pub fn new(offline: bool) -> std::io::Result<Self> {
        Self::open(offline, None)
    }

    /// Open an isolated CI context. Requires the SDK's CI revision and a private
    /// job directory. This does not grant consent.
    pub fn for_ci(offline: bool, directory: &Path) -> std::io::Result<Self> {
        Self::open(offline, Some(directory))
    }

    fn open(offline: bool, ci: Option<&Path>) -> std::io::Result<Self> {
        let offline = offline
            || std::env::var("FERRIKI_ASSETS_REMOTE")
                .is_ok_and(|s| matches!(s.trim().to_ascii_lowercase().as_str(), "0" | "false"));
        let mut options = HostedOptions::default();
        options.offline = offline;
        options.interaction = Interaction::Terminal;
        let client = if let Some(directory) = ci {
            options.state_root = Some(directory.to_owned());
            Client::hosted_for_ci("ferriki", VERSION, options, None)
        } else {
            Client::hosted("ferriki", VERSION, options)
        }
        .map_err(settings_error)?;
        Ok(Self {
            client: Arc::new(client),
            offline,
        })
    }

    /// Show the SDK's hosted permission dialog from interactive settings only.
    pub fn request_permission(&self) -> std::io::Result<()> {
        self.client
            .request_hosted_opt_in_in_settings(PURPOSE)
            .map(|_| ())
            .map_err(settings_error)
    }

    /// Call only after an informed CI operator explicitly approves this job.
    pub fn enable_ci_after_consent(&self) -> std::io::Result<()> {
        self.client
            .enable_ci_reporting(CiConsent::Informed)
            .map(|_| ())
            .map_err(settings_error)
    }

    /// SDK status as JSON, including effective permission and `deletion_pending`.
    pub fn status(&self) -> std::io::Result<serde_json::Value> {
        Ok(serde_json::to_value(
            self.client.status().map_err(settings_error)?,
        )?)
    }

    /// Preview pending reports as JSON without credentials.
    pub fn preview(&self) -> std::io::Result<String> {
        self.client.preview().map_err(settings_error)
    }

    /// Disable reporting and clear pending events, or remove that block.
    pub fn set_disabled(&self, disabled: bool) -> std::io::Result<()> {
        self.client.set_disabled(disabled).map_err(settings_error)
    }

    /// Withdraw permission and discard pending reports.
    pub fn withdraw(&self) -> std::io::Result<()> {
        self.client.set_opt_in(false).map_err(settings_error)
    }

    /// Disable reporting and queue authenticated deletion. Flush and check
    /// status later for acknowledgement.
    pub fn delete(&self) -> std::io::Result<()> {
        self.client.delete().map_err(settings_error)
    }

    /// Hand off pending work. The host must implement the worker dispatch.
    pub fn flush_in_background(&self) -> std::io::Result<bool> {
        self.client.flush_in_background().map_err(settings_error)
    }

    /// Run only in the worker process with the SDK-supplied nonce.
    pub fn run_background_worker(&self, nonce: &str) -> std::io::Result<bool> {
        self.client
            .run_background_worker(nonce)
            .map_err(settings_error)
    }

    pub(crate) fn transfer(&self, path: &str) {
        let kind = if path.starts_with("themes/") {
            "theme"
        } else if path.ends_with(".fkbc") {
            "bytecode"
        } else {
            "grammar"
        };
        let _ = self.client.record("resource.download", || {
            [("kind".into(), kind.into())].into()
        });
    }

    pub(crate) fn language(&self, id: &str, source: &str) {
        if let Some(category) = self
            .client
            .category_or_other("language.use", "language", id)
        {
            let _ = self.client.record_once(
                "language.use",
                [
                    ("language".into(), category.into()),
                    ("source".into(), source.into()),
                ]
                .into(),
            );
        }
    }
}

#[cfg(test)]
impl Reporting {
    pub(crate) fn synthetic(root: &Path) -> Self {
        let client = Client::registered("http://127.0.0.1:1", root, "ferriki", VERSION)
            .unwrap()
            .with_policy(app_tracking::telemetry::Policy {
                offline: true,
                ..Default::default()
            });
        client.set_opt_in(true).unwrap();
        Self {
            client: Arc::new(client),
            offline: true,
        }
    }

    pub(crate) fn rows(&self) -> Vec<serde_json::Value> {
        serde_json::from_str::<serde_json::Value>(&self.preview().unwrap()).unwrap()["open"]
            .as_array()
            .unwrap()
            .clone()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{Highlighter, StandardAssetCatalogs};

    #[test]
    fn offline_highlights_are_distinct_from_dependency_loads_and_transfers() {
        let root = std::env::temp_dir().join(format!("ferriki-usage-{}", std::process::id()));
        let reporting = Reporting::synthetic(&root);
        let mut assets =
            StandardAssetCatalogs::load_from_root(Path::new("assets/standard")).unwrap();
        assets.reporting = Some(reporting.clone());
        let mut highlighter = Highlighter::builder()
            .with_assets(assets)
            .load_languages(["vue"])
            .build()
            .unwrap();
        let deps = reporting.rows();
        assert!(!deps.is_empty());
        assert!(
            deps.iter().all(|row| row["metric"] == "language.use"
                && row["dimensions"]["source"] == "dependency")
        );
        assert!(highlighter.highlight("x", "ts", "unknown").is_err());
        assert_eq!(deps, reporting.rows());
        highlighter.highlight("x", "ts", "nord").unwrap();
        highlighter.highlight("x", "typescript", "nord").unwrap();
        let rows = reporting.rows();
        let explicit: Vec<_> = rows
            .iter()
            .filter(|row| row["dimensions"]["source"] == "explicit")
            .collect();
        assert_eq!(explicit.len(), 1);
        assert_eq!(explicit[0]["dimensions"]["language"], "typescript");
        assert_eq!(explicit[0]["count"], 1);
        assert!(!reporting.flush_in_background().unwrap());
        reporting.withdraw().unwrap();
        highlighter.highlight("x", "rust", "nord").unwrap();
        assert!(reporting.rows().is_empty());
        reporting.set_disabled(true).unwrap();
        assert_eq!(reporting.status().unwrap()["disabled"], true);
        std::fs::remove_dir_all(root).unwrap();
    }
}
