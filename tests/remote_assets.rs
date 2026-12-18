//! The `remote` feature against a local mirror: payloads are downloaded once,
//! verified before they are cached, and served from the cache afterwards.
#![cfg(all(feature = "remote", not(target_arch = "wasm32")))]

use std::collections::HashMap;
use std::io::{BufRead, BufReader, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

use ferriki::{ErrorKind, Highlighter, RemoteAssets, StandardAssetCatalogs};

const COMMIT: &str = "0123456789abcdef0123456789abcdef01234567";

/// Serves the local catalog at its immutable hash paths, one request per
/// connection. Individual paths can be replaced to simulate a bad mirror.
struct Mirror {
    url: String,
    requests: Arc<AtomicUsize>,
    overrides: Arc<Mutex<HashMap<String, Option<Vec<u8>>>>>,
}

impl Mirror {
    fn start() -> Self {
        let listener = TcpListener::bind("127.0.0.1:0").expect("bind");
        let url = format!("http://{}", listener.local_addr().expect("address"));
        let requests = Arc::new(AtomicUsize::new(0));
        let overrides = Arc::new(Mutex::new(HashMap::new()));
        let (count, replaced) = (Arc::clone(&requests), Arc::clone(&overrides));
        std::thread::spawn(move || {
            for stream in listener.incoming().flatten() {
                count.fetch_add(1, Ordering::SeqCst);
                serve(stream, &replaced);
            }
        });
        Self {
            url,
            requests,
            overrides,
        }
    }

    fn requests(&self) -> usize {
        self.requests.load(Ordering::SeqCst)
    }

    /// `None` answers 404; `Some(bytes)` answers 200 with those bytes.
    fn replace(&self, path: &str, body: Option<Vec<u8>>) {
        self.overrides.lock().unwrap().insert(cdn_path(path), body);
    }
}

fn serve(mut stream: TcpStream, overrides: &Mutex<HashMap<String, Option<Vec<u8>>>>) {
    let mut request_line = String::new();
    let mut reader = BufReader::new(stream.try_clone().expect("clone"));
    reader.read_line(&mut request_line).expect("request line");
    let mut header = String::new();
    while reader.read_line(&mut header).is_ok_and(|read| read > 2) {
        header.clear();
    }
    let path = request_line
        .split_whitespace()
        .nth(1)
        .unwrap_or("/")
        .to_owned();
    let body = match overrides.lock().unwrap().get(&path) {
        Some(replaced) => replaced.clone(),
        None => relative_path(&path)
            .and_then(|relative| std::fs::read(catalog_dir().join(relative)).ok()),
    };
    let response = match body {
        Some(body) => {
            let mut head = format!(
                "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                body.len()
            )
            .into_bytes();
            head.extend(body);
            head
        }
        None => {
            b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".to_vec()
        }
    };
    let _ = stream.write_all(&response);
}

fn cdn_path(path: &str) -> String {
    let release = ferriki_asset_gen::ReleaseManifest::from_json(
        &std::fs::read_to_string(catalog_dir().join("release-manifest.json")).unwrap(),
    )
    .unwrap();
    let digest = &release.assets[path].sha256;
    let mut value = u64::from_str_radix(&digest[..16], 16).unwrap() % 62_u64.pow(8);
    let mut chars = ['0'; 8];
    for ch in chars.iter_mut().rev() {
        *ch = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
            .chars()
            .nth((value % 62) as usize)
            .unwrap();
        value /= 62;
    }
    let hash: String = chars.into_iter().collect();
    if let Some(id) = path.strip_prefix("languages/").and_then(|s| {
        s.strip_suffix(".fkgram")
            .or_else(|| s.strip_suffix(".fkbc"))
    }) {
        format!("/{id}/{hash}")
    } else {
        let id = path
            .strip_prefix("themes/")
            .unwrap()
            .strip_suffix(".fktheme")
            .unwrap();
        format!("/themes/{id}/{hash}")
    }
}
fn relative_path(request: &str) -> Option<String> {
    let release = ferriki_asset_gen::ReleaseManifest::from_json(
        &std::fs::read_to_string(catalog_dir().join("release-manifest.json")).unwrap(),
    )
    .unwrap();
    release
        .assets
        .keys()
        .find(|key| cdn_path(key) == request)
        .cloned()
}

fn catalog_dir() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("assets/standard")
}

/// A fresh cache directory per call. The counter keeps parallel tests apart on
/// platforms whose clock has only microsecond resolution.
fn temp_cache() -> PathBuf {
    static NEXT: AtomicUsize = AtomicUsize::new(0);
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let serial = NEXT.fetch_add(1, Ordering::SeqCst);
    std::env::temp_dir().join(format!(
        "ferriki-remote-{}-{nanos}-{serial}",
        std::process::id()
    ))
}

fn settings(mirror: &Mirror, cache: &Path) -> RemoteAssets {
    RemoteAssets::default()
        .with_remote(Some(true))
        .with_base_url(Some(mirror.url.clone()))
        .with_cache_dir(Some(cache.to_path_buf()))
        .with_commit(Some(COMMIT.to_owned()))
}

fn load(settings: RemoteAssets, language: &str, theme: &str) -> ferriki::Result<Highlighter> {
    Highlighter::builder()
        .with_assets(StandardAssetCatalogs::remote(settings)?)
        .load_languages([language])
        .load_themes([theme])
        .build()
}

#[test]
fn downloads_once_then_highlights_from_the_cache_offline() {
    let mirror = Mirror::start();
    let cache = temp_cache();

    let mut highlighter = load(settings(&mirror, &cache), "rust", "nord").expect("remote load");
    let html = highlighter
        .highlight_html_lines("fn main() {}", "rust", "nord", &Default::default())
        .expect("highlight");
    assert!(html.lines[0].contains("<span"));
    let downloads = mirror.requests();
    assert!(downloads >= 2, "grammar and theme were downloaded");
    assert!(std::fs::read_dir(&cache).unwrap().count() >= 2);

    let offline = settings(&mirror, &cache).with_remote(Some(false));
    load(offline, "rust", "nord").expect("cached payloads load without downloads");
    assert_eq!(
        mirror.requests(),
        downloads,
        "the cache served every payload"
    );

    std::fs::remove_dir_all(cache).unwrap();
}

#[test]
fn tampered_downloads_are_rejected_and_never_cached() {
    let mirror = Mirror::start();
    let cache = temp_cache();
    mirror.replace(
        "themes/nord.fktheme",
        Some(b"not the pinned theme".to_vec()),
    );

    let error = load(settings(&mirror, &cache), "rust", "nord").expect_err("tampered theme");
    assert_eq!(error.kind(), ErrorKind::AssetIntegrity);
    let cached: Vec<_> = std::fs::read_dir(&cache)
        .map(|entries| entries.flatten().map(|entry| entry.file_name()).collect())
        .unwrap_or_default();
    let nord = ferriki::AssetDigest::of(
        &std::fs::read(catalog_dir().join("themes/nord.fktheme")).unwrap(),
    );
    assert!(!cached.iter().any(|name| name == nord.as_str()));

    let _ = std::fs::remove_dir_all(cache);
}

#[test]
fn a_corrupt_cache_entry_is_replaced_by_a_fresh_download() {
    let mirror = Mirror::start();
    let cache = temp_cache();
    let theme = std::fs::read(catalog_dir().join("themes/nord.fktheme")).unwrap();
    let digest = ferriki::AssetDigest::of(&theme);
    std::fs::create_dir_all(&cache).unwrap();
    std::fs::write(cache.join(digest.as_str()), b"truncated").unwrap();

    load(settings(&mirror, &cache), "rust", "nord").expect("recovers from a corrupt entry");
    assert_eq!(std::fs::read(cache.join(digest.as_str())).unwrap(), theme);

    std::fs::remove_dir_all(cache).unwrap();
}

#[test]
fn download_failures_and_offline_misses_have_distinct_errors() {
    let mirror = Mirror::start();
    let cache = temp_cache();
    mirror.replace("languages/rust.fkgram", None);

    let error = load(settings(&mirror, &cache), "rust", "nord").expect_err("404");
    assert_eq!(error.kind(), ErrorKind::AssetDownload);
    assert!(error.to_string().contains("HTTP 404"), "{error}");

    let offline = settings(&mirror, &temp_cache()).with_remote(Some(false));
    let error = load(offline, "rust", "nord").expect_err("offline miss");
    assert_eq!(error.kind(), ErrorKind::AssetUnavailable);
    assert!(
        error.to_string().contains("pre-populate the cache"),
        "{error}"
    );

    let unreachable =
        settings(&mirror, &temp_cache()).with_base_url(Some("http://127.0.0.1:9".to_owned()));
    let error = load(unreachable, "rust", "nord").expect_err("unreachable mirror");
    assert_eq!(error.kind(), ErrorKind::AssetDownload);

    let _ = std::fs::remove_dir_all(cache);
}

#[test]
fn content_addressed_checkout_loads_without_a_release_commit() {
    let mirror = Mirror::start();
    let cache = temp_cache();
    let without_commit = settings(&mirror, &cache).with_commit(None);
    let mut highlighter = load(without_commit, "rust", "nord").expect("digest URLs need no commit");
    assert!(
        !highlighter
            .highlight("fn main() {}", "rust", "nord")
            .unwrap()
            .tokens
            .is_empty()
    );
    assert!(mirror.requests() > 0);
    let _ = std::fs::remove_dir_all(cache);
}

#[test]
fn isolated_ci_reporting_keeps_offline_cache_use_separate_from_downloads() {
    // Set process policy in a child so other tests never inherit the CI grant.
    const CHILD: &str = "FERRIKI_TEST_REPORTING_ROOT";
    let Some(root) = std::env::var_os(CHILD).map(PathBuf::from) else {
        let root = temp_cache();
        let mut directory = std::fs::DirBuilder::new();
        #[cfg(unix)]
        {
            use std::os::unix::fs::DirBuilderExt;
            directory.mode(0o700);
        }
        directory.create(&root).unwrap();
        directory.create(root.join("job")).unwrap();
        let status = std::process::Command::new(std::env::current_exe().unwrap())
            .args([
                "--exact",
                "isolated_ci_reporting_keeps_offline_cache_use_separate_from_downloads",
            ])
            .env(CHILD, &root)
            .env("APP_TRACKING_STATE_DIR", root.join("personal"))
            .env("CI", "true")
            .env("APP_TRACKING_CI", "telemetry-v1")
            .env("FERRIKI_ASSETS_REMOTE", "0")
            .env_remove("DO_NOT_TRACK")
            .env_remove("APP_TRACKING_TELEMETRY")
            .env_remove("FERRIKI_ASSETS_PROTECTED")
            .status()
            .unwrap();
        std::fs::remove_dir_all(root).unwrap();
        assert!(status.success());
        return;
    };

    let mirror = Mirror::start();
    let cache = root.join("cache");
    let session = ferriki::Reporting::for_ci(false, &root.join("job")).unwrap();
    let catalogs = |remote| {
        StandardAssetCatalogs::remote_with_reporting(
            settings(&mirror, &cache).with_remote(Some(remote)),
            &session,
        )
        .unwrap()
    };
    let rows = || {
        serde_json::from_str::<serde_json::Value>(&session.preview().unwrap()).unwrap()["open"]
            .as_array()
            .unwrap()
            .clone()
    };
    assert_eq!(session.status().unwrap()["collect_opt_in"], false);
    Highlighter::builder()
        .with_assets(catalogs(true))
        .load_languages(["json"])
        .build()
        .unwrap();
    assert!(rows().is_empty());

    session.enable_ci_after_consent().unwrap();
    let before = mirror.requests();
    Highlighter::builder()
        .with_assets(catalogs(true))
        .load_languages(["rust"])
        .load_themes(["nord"])
        .build()
        .unwrap();
    let downloads = mirror.requests() - before;
    assert!(downloads >= 2);
    let transfers = || {
        rows()
            .iter()
            .filter(|row| row["metric"] == "resource.download")
            .map(|row| row["count"].as_u64().unwrap() as usize)
            .sum::<usize>()
    };
    assert_eq!(transfers(), downloads);
    let mut cached = Highlighter::builder()
        .with_assets(catalogs(false))
        .build()
        .unwrap();
    cached.highlight("fn main() {}", "rust", "nord").unwrap();
    assert_eq!(transfers(), downloads);
    assert_eq!(mirror.requests(), before + downloads);
    assert!(
        rows()
            .iter()
            .any(|row| row["dimensions"]["source"] == "explicit"
                && row["dimensions"]["language"] == "rust")
    );
    assert!(!session.flush_in_background().unwrap());
    session.delete().unwrap();
    assert_eq!(session.status().unwrap()["deletion_pending"], true);
    assert!(rows().is_empty());
}
