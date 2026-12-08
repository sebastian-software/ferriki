#[cfg(all(feature = "remote", not(target_arch = "wasm32")))]
use crate::remote::{RemoteAssetSource, RemoteAssets};
use ferriki_asset_gen::ReleaseManifest;
use ferriki_asset_gen::{
    FORMAT_VERSION, LanguageAsset, LanguageAssetEntry, LanguageManifest, ThemeAsset,
    ThemeAssetEntry, ThemeManifest, decode_language_asset, decode_language_manifest,
    decode_theme_asset, decode_theme_manifest,
};
use std::borrow::Cow;
use std::cell::RefCell;
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Arc;

use crate::asset_source::InternalVerifiedSource;
use crate::{AssetMetadata, AssetSource, Error, ErrorKind, Result};

#[cfg(all(
    feature = "remote",
    feature = "usage-reporting",
    not(target_arch = "wasm32")
))]
use std::sync::atomic::{AtomicBool, Ordering};

/// Lazy, cached standard language and theme catalogs passed to
/// [`crate::HighlighterBuilder::with_assets`].
///
/// Construct from a local catalog directory ([`Self::load_from_root`]),
/// embedded bytes ([`Self::from_embedded`]), a release-verified source
/// ([`Self::from_release_manifest`] / [`Self::from_source`]), or the optional
/// release-pinned CDN (`StandardAssetCatalogs::remote` with the `remote` feature).
pub struct StandardAssetCatalogs {
    pub(crate) languages: LanguageAssetCatalog,
    pub(crate) themes: ThemeAssetCatalog,
    #[cfg(all(
        feature = "remote",
        feature = "usage-reporting",
        not(target_arch = "wasm32")
    ))]
    download_reporting: Option<Arc<AtomicBool>>,
}

impl std::fmt::Debug for StandardAssetCatalogs {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("StandardAssetCatalogs")
            .field("languages", &self.languages.entries_by_id.len())
            .field("themes", &self.themes.entries_by_id.len())
            .finish_non_exhaustive()
    }
}

impl StandardAssetCatalogs {
    /// Loads language and theme manifests from `<root_dir>/languages/manifest.fkindex`
    /// and `<root_dir>/themes/manifest.fkindex`.
    ///
    /// Grammar and theme payloads remain lazy on disk until first use. This
    /// constructor validates asset filenames, binary format versions, and
    /// decoded structure, but does not verify release SHA-256 digests; use
    /// [`Self::from_release_manifest`] for digest-verified offline catalogs.
    pub fn load_from_root(root_dir: &Path) -> Result<Self> {
        Ok(Self {
            #[cfg(all(
                feature = "remote",
                feature = "usage-reporting",
                not(target_arch = "wasm32")
            ))]
            download_reporting: None,
            languages: LanguageAssetCatalog::load_from_dir(&root_dir.join("languages"))?,
            themes: ThemeAssetCatalog::load_from_dir(&root_dir.join("themes"))?,
        })
    }

    /// Builds lazy catalogs from embedded binary manifests and asset bytes.
    ///
    /// The binary format is versioned and validated on load. Applications can
    /// use `include_bytes!` for the manifests and chosen assets, without a
    /// filesystem or a Node package at runtime.
    pub fn from_embedded(
        language_manifest: &[u8],
        language_assets: impl IntoIterator<Item = (String, Cow<'static, [u8]>)>,
        theme_manifest: &[u8],
        theme_assets: impl IntoIterator<Item = (String, Cow<'static, [u8]>)>,
    ) -> Result<Self> {
        Ok(Self {
            #[cfg(all(
                feature = "remote",
                feature = "usage-reporting",
                not(target_arch = "wasm32")
            ))]
            download_reporting: None,
            languages: LanguageAssetCatalog::from_embedded(
                language_manifest,
                language_assets.into_iter().collect(),
            )?,
            themes: ThemeAssetCatalog::from_embedded(
                theme_manifest,
                theme_assets.into_iter().collect(),
            )?,
        })
    }

    /// Creates lazy, verified catalogs from binary manifests, a caller-supplied
    /// trusted release manifest that pins every payload, and a digest-addressed
    /// source. This is [`Self::from_source`] with the metadata taken from the
    /// release manifest.
    pub fn from_release_manifest(
        language_manifest: &[u8],
        theme_manifest: &[u8],
        release: &ReleaseManifest,
        source: impl AssetSource + 'static,
    ) -> Result<Self> {
        let metadata = release
            .assets
            .iter()
            .map(|(path, asset)| Ok((path.clone(), AssetMetadata::from_release_asset(asset)?)))
            .collect::<Result<Vec<_>>>()?;
        Self::from_source(language_manifest, theme_manifest, metadata, source)
    }

    /// Loads this release's standard catalogs, downloading each payload from the
    /// release-pinned CDN on first use and caching it by digest (ADR 0013).
    ///
    /// The catalog manifests and the release manifest are compiled in, so
    /// language and theme resolution works offline. See [`RemoteAssets`] for
    /// the mirror, cache, commit and download settings and their environment
    /// variables.
    #[cfg(all(feature = "remote", not(target_arch = "wasm32")))]
    pub fn remote(settings: RemoteAssets) -> Result<Self> {
        Self::remote_inner(
            settings,
            #[cfg(feature = "usage-reporting")]
            None,
        )
    }

    /// Loads the standard remote catalogs and observes completed verified downloads.
    #[cfg(all(
        feature = "remote",
        feature = "usage-reporting",
        not(target_arch = "wasm32")
    ))]
    pub fn remote_with_usage_reporting(
        settings: RemoteAssets,
        reporting: crate::reporting::UsageReporter,
    ) -> Result<Self> {
        Self::remote_inner(settings, Some(reporting))
    }

    #[cfg(all(feature = "remote", not(target_arch = "wasm32")))]
    fn remote_inner(
        settings: RemoteAssets,
        #[cfg(feature = "usage-reporting")] reporting: Option<crate::reporting::UsageReporter>,
    ) -> Result<Self> {
        const LANGUAGES: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/languages.fkindex"));
        const THEMES: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/themes.fkindex"));
        const RELEASE: &str = include_str!(concat!(env!("OUT_DIR"), "/release-manifest.json"));
        let release = ReleaseManifest::from_json(RELEASE).map_err(|source| {
            Error::new(
                ErrorKind::AssetFormat,
                "Failed to parse the release manifest.",
            )
            .with_source(source)
        })?;
        let resolved = settings.resolve(&release, |key| std::env::var(key).ok())?;
        let cache_dir = resolved.cache_dir.clone();
        let source = RemoteAssetSource::new(&release, resolved, true)?;
        #[cfg(feature = "usage-reporting")]
        let (source, download_reporting) = match reporting {
            Some(reporting) => {
                let active = Arc::new(AtomicBool::new(false));
                (
                    source.with_usage_reporting(reporting, Arc::clone(&active)),
                    Some(active),
                )
            }
            None => (source, None),
        };
        let catalogs = Self::from_verified_release_manifest(LANGUAGES, THEMES, &release, source)?
            .with_decoded_cache(cache_dir);
        #[cfg(feature = "usage-reporting")]
        let catalogs = Self {
            download_reporting,
            ..catalogs
        };
        Ok(catalogs)
    }

    #[cfg(all(
        feature = "remote",
        feature = "usage-reporting",
        not(target_arch = "wasm32")
    ))]
    pub(crate) fn enable_download_reporting(&self) {
        if let Some(active) = &self.download_reporting {
            active.store(true, Ordering::Relaxed);
        }
    }

    /// Creates lazy, verified catalogs backed by a crate-internal source that
    /// returns proof-carrying [`crate::asset_source::VerifiedBytes`].
    pub(crate) fn from_verified_release_manifest(
        language_manifest: &[u8],
        theme_manifest: &[u8],
        release: &ReleaseManifest,
        source: impl InternalVerifiedSource + 'static,
    ) -> Result<Self> {
        let metadata = release
            .assets
            .iter()
            .map(|(path, asset)| Ok((path.clone(), AssetMetadata::from_release_asset(asset)?)))
            .collect::<Result<Vec<_>>>()?;
        Self::from_verified_source(
            language_manifest,
            theme_manifest,
            metadata,
            VerifiedSource::Internal(Arc::new(source)),
        )
    }

    /// Creates lazy, verified catalogs from binary manifests and a digest-addressed source.
    /// Metadata keys are `languages/<asset_file>` and `themes/<asset_file>`.
    /// The manifests and metadata must come from the same trusted release.
    /// No payload is read until its language or theme is loaded.
    pub fn from_source(
        language_manifest: &[u8],
        theme_manifest: &[u8],
        metadata: impl IntoIterator<Item = (String, AssetMetadata)>,
        source: impl AssetSource + 'static,
    ) -> Result<Self> {
        Self::from_verified_source(
            language_manifest,
            theme_manifest,
            metadata,
            VerifiedSource::External(Arc::new(source)),
        )
    }

    fn from_verified_source(
        language_manifest: &[u8],
        theme_manifest: &[u8],
        metadata: impl IntoIterator<Item = (String, AssetMetadata)>,
        source: VerifiedSource,
    ) -> Result<Self> {
        let languages = decode_language_manifest(language_manifest).map_err(|source| {
            Error::new(
                ErrorKind::AssetFormat,
                "Failed to decode language manifest.",
            )
            .with_source(source)
        })?;
        let themes = decode_theme_manifest(theme_manifest).map_err(|source| {
            Error::new(ErrorKind::AssetFormat, "Failed to decode theme manifest.")
                .with_source(source)
        })?;
        let metadata: HashMap<_, _> = metadata.into_iter().collect();
        for path in languages
            .entries
            .iter()
            .map(|entry| format!("languages/{}", entry.asset_file))
            .chain(
                themes
                    .entries
                    .iter()
                    .map(|entry| format!("themes/{}", entry.asset_file)),
            )
        {
            metadata
                .get(&path)
                .ok_or_else(|| {
                    Error::new(
                        ErrorKind::AssetFormat,
                        format!("Release metadata is missing `{path}`."),
                    )
                })?
                .validate_format()?;
        }
        let metadata = Arc::new(metadata);
        Ok(Self {
            #[cfg(all(
                feature = "remote",
                feature = "usage-reporting",
                not(target_arch = "wasm32")
            ))]
            download_reporting: None,
            languages: LanguageAssetCatalog::from_manifest(
                languages,
                AssetStore::Verified {
                    prefix: "languages",
                    metadata: Arc::clone(&metadata),
                    source: source.clone(),
                    decoded_cache: None,
                },
            )?,
            themes: ThemeAssetCatalog::from_manifest(
                themes,
                AssetStore::Verified {
                    prefix: "themes",
                    metadata,
                    source,
                    decoded_cache: None,
                },
            )?,
        })
    }

    pub(crate) fn with_decoded_cache(mut self, root: PathBuf) -> Self {
        if let AssetStore::Verified { decoded_cache, .. } = &mut self.languages.asset_store {
            *decoded_cache = Some(root);
        }
        self
    }

    /// Enumerates bundled language IDs without decoding grammar payloads.
    pub fn language_ids(&self) -> impl Iterator<Item = &str> {
        self.languages
            .manifest()
            .entries
            .iter()
            .map(|entry| entry.id.as_str())
    }

    /// Enumerates bundled theme IDs without decoding theme payloads.
    pub fn theme_ids(&self) -> impl Iterator<Item = &str> {
        self.themes
            .manifest()
            .entries
            .iter()
            .map(|entry| entry.id.as_str())
    }

    /// Resolves a standard language ID, alias, or scope name.
    pub fn resolve_language(&self, requested: &str) -> Option<&str> {
        self.languages.resolve_id(requested)
    }
}

#[derive(Clone)]
enum VerifiedSource {
    External(Arc<dyn AssetSource>),
    Internal(Arc<dyn InternalVerifiedSource>),
}

impl VerifiedSource {
    fn read_verified_or_check(
        &self,
        metadata: &AssetMetadata,
        validate_format: bool,
    ) -> Result<Cow<'_, [u8]>> {
        if validate_format {
            metadata.validate_format()?;
        }
        match self {
            Self::External(source) => {
                let bytes = source.read_bounded(metadata.digest(), metadata.size())?;
                metadata.verify_bytes(&bytes)?;
                Ok(bytes)
            }
            Self::Internal(source) => {
                let verified = source.read_verified(metadata.digest(), metadata.size())?;
                if verified.digest() != metadata.digest()
                    || verified.len() as u64 != metadata.size()
                {
                    return Err(Error::new(
                        ErrorKind::AssetIntegrity,
                        format!(
                            "Asset {} failed its SHA-256 or byte-size check.",
                            metadata.digest().as_str()
                        ),
                    ));
                }
                Ok(Cow::Owned(verified.into_bytes()))
            }
        }
    }
}

enum AssetStore {
    Directory(PathBuf),
    Embedded(HashMap<String, Cow<'static, [u8]>>),
    Verified {
        prefix: &'static str,
        metadata: Arc<HashMap<String, AssetMetadata>>,
        source: VerifiedSource,
        decoded_cache: Option<PathBuf>,
    },
}

impl AssetStore {
    fn read(&self, file: &str) -> Result<Cow<'_, [u8]>> {
        if Path::new(file).components().count() != 1
            || Path::new(file).file_name().and_then(|name| name.to_str()) != Some(file)
            || file == "."
            || file == ".."
        {
            return Err(Error::new(
                ErrorKind::AssetFormat,
                format!("Invalid Ferriki asset filename `{file}`."),
            ));
        }
        match self {
            Self::Verified {
                prefix,
                metadata,
                source,
                decoded_cache,
            } => {
                let metadata = metadata.get(&format!("{prefix}/{file}")).ok_or_else(|| {
                    Error::new(
                        ErrorKind::AssetFormat,
                        format!("Release metadata is missing `{prefix}/{file}`."),
                    )
                })?;
                if file.ends_with(".fkbc") {
                    if !ferriki_textmate::supports_precompiled_patterns_version(
                        metadata.format_version(),
                    ) {
                        return Err(Error::new(
                            ErrorKind::AssetFormat,
                            "Unsupported precompiled pattern version.",
                        ));
                    }
                    if let Some((root, decoded)) = decoded_cache.as_deref().zip(metadata.decoded())
                    {
                        if let Some(bytes) = crate::precompiled_cache::read(root, decoded) {
                            return Ok(Cow::Owned(bytes));
                        }
                        let bytes = source.read_verified_or_check(metadata, false)?;
                        return crate::precompiled_cache::prepare(root, decoded, &bytes)
                            .map(Cow::Owned);
                    }
                    return source.read_verified_or_check(metadata, false);
                }
                source.read_verified_or_check(metadata, true)
            }
            Self::Directory(dir) => read_bytes(&dir.join(file)).map(Cow::Owned),
            Self::Embedded(assets) => assets
                .get(file)
                .map(|bytes| Cow::Borrowed(bytes.as_ref()))
                .ok_or_else(|| {
                    Error::new(
                        ErrorKind::AssetIo,
                        format!("Embedded Ferriki asset `{file}` is missing."),
                    )
                }),
        }
    }
}

pub(crate) struct LanguageAssetCatalog {
    asset_store: AssetStore,
    manifest: LanguageManifest,
    entries_by_id: HashMap<String, LanguageAssetEntry>,
    ids_by_scope: HashMap<String, String>,
    aliases: HashMap<String, String>,
    cache: RefCell<HashMap<String, Arc<LanguageAsset>>>,
}

#[derive(Clone, Copy)]
pub(crate) enum PreparedCoverage {
    Complete,
    Delegated,
}

impl PreparedCoverage {
    fn for_version(version: u32) -> Self {
        if version >> 24 >= 3 {
            Self::Delegated
        } else {
            Self::Complete
        }
    }
}

impl LanguageAssetCatalog {
    pub(crate) fn attach_precompiled(
        &self,
        id: &str,
        registry: &mut ferriki_textmate::SyncRegistry,
    ) -> Option<PreparedCoverage> {
        if let Some(entry) = self.entries_by_id.get(id)
            && let Some(stem) = entry.asset_file.strip_suffix(".fkgram")
            && let AssetStore::Verified {
                prefix,
                metadata,
                decoded_cache: Some(root),
                ..
            } = &self.asset_store
            && let Some(metadata) = metadata.get(&format!("{prefix}/{stem}.fkbc"))
            && ferriki_textmate::supports_precompiled_patterns_version(metadata.format_version())
            && let Some(decoded) = metadata.decoded()
            && let Some((file, index)) = crate::precompiled_cache::read_indexed(root, decoded)
            && registry.add_precompiled_patterns_file(file, &index).is_ok()
        {
            return Some(PreparedCoverage::for_version(metadata.format_version()));
        }
        let bytes = self.load_precompiled(id)?;
        if bytes.starts_with(b"FERRONI\0") {
            registry.add_precompiled_patterns_owned(bytes).ok()?;
            return Some(PreparedCoverage::Complete);
        }
        let bytes = ferriki_textmate::decompress_precompiled_patterns(&bytes).ok()?;
        let version = u32::from_le_bytes(bytes.get(8..12)?.try_into().ok()?);
        registry.add_precompiled_patterns_owned(bytes).ok()?;
        Some(PreparedCoverage::for_version(version))
    }

    /// Bytecode is an optional optimization. Missing or unverifiable bytes leave
    /// the source grammar usable, including with older catalogs and offline caches.
    pub(crate) fn load_precompiled(&self, id: &str) -> Option<Vec<u8>> {
        let entry = self.entries_by_id.get(id)?;
        let stem = entry.asset_file.strip_suffix(".fkgram")?;
        self.asset_store
            .read(&format!("{stem}.fkbc"))
            .ok()
            .map(Cow::into_owned)
    }

    pub(crate) fn load_from_dir(asset_dir: &Path) -> Result<Self> {
        let manifest_path = asset_dir.join("manifest.fkindex");
        let manifest = decode_language_manifest(&read_bytes(&manifest_path)?).map_err(|err| {
            Error::new(
                ErrorKind::AssetFormat,
                format!("Failed to decode language manifest: {err}"),
            )
        })?;
        Self::from_manifest(manifest, AssetStore::Directory(asset_dir.to_path_buf()))
    }

    /// Creates a catalog from an embedded manifest and lazy asset byte map.
    pub(crate) fn from_embedded(
        manifest_bytes: &[u8],
        assets: HashMap<String, Cow<'static, [u8]>>,
    ) -> Result<Self> {
        let manifest = decode_language_manifest(manifest_bytes).map_err(|err| {
            Error::new(
                ErrorKind::AssetFormat,
                format!("Failed to decode language manifest: {err}"),
            )
        })?;
        Self::from_manifest(manifest, AssetStore::Embedded(assets))
    }

    fn from_manifest(manifest: LanguageManifest, asset_store: AssetStore) -> Result<Self> {
        validate_format_version("language manifest", manifest.format_version)?;
        let mut entries_by_id = HashMap::with_capacity(manifest.entries.len());
        let mut ids_by_scope = HashMap::with_capacity(manifest.entries.len());
        let mut aliases = HashMap::new();

        for entry in &manifest.entries {
            for alias in &entry.aliases {
                aliases.insert(alias.clone(), entry.id.clone());
            }
            ids_by_scope.insert(entry.scope_name.clone(), entry.id.clone());
            entries_by_id.insert(entry.id.clone(), entry.clone());
        }

        Ok(Self {
            asset_store,
            manifest,
            entries_by_id,
            ids_by_scope,
            aliases,
            cache: RefCell::new(HashMap::new()),
        })
    }

    pub(crate) fn manifest(&self) -> &LanguageManifest {
        &self.manifest
    }

    pub(crate) fn resolve_id(&self, requested: &str) -> Option<&str> {
        if let Some((resolved_id, _entry)) = self.entries_by_id.get_key_value(requested) {
            return Some(resolved_id.as_str());
        }
        if let Some(resolved_id) = self.ids_by_scope.get(requested) {
            return Some(resolved_id);
        }
        self.aliases.get(requested).map(String::as_str)
    }

    pub(crate) fn scope_name(&self, id: &str) -> Option<&str> {
        self.entries_by_id
            .get(id)
            .map(|entry| entry.scope_name.as_str())
    }

    pub(crate) fn embedded_langs(&self, id: &str) -> Option<&[String]> {
        self.entries_by_id
            .get(id)
            .map(|entry| entry.embedded_langs.as_slice())
    }

    /// Returns the verified release manifest's `.fkbc` format version for `id`,
    /// if the release pins a precompiled sidecar for this language.
    pub(crate) fn precompiled_format_version(&self, id: &str) -> Option<u32> {
        let entry = self.entries_by_id.get(id)?;
        let stem = entry.asset_file.strip_suffix(".fkgram")?;
        let AssetStore::Verified {
            prefix, metadata, ..
        } = &self.asset_store
        else {
            return None;
        };
        metadata
            .get(&format!("{prefix}/{stem}.fkbc"))
            .map(AssetMetadata::format_version)
    }

    pub(crate) fn load_asset(&self, requested: &str) -> Result<Option<Arc<LanguageAsset>>> {
        let Some(resolved_id) = self.resolve_id(requested) else {
            return Ok(None);
        };

        if let Some(cached) = self.cache.borrow().get(resolved_id) {
            return Ok(Some(cached.clone()));
        }

        let entry = self.entries_by_id.get(resolved_id).ok_or_else(|| {
            Error::from_reason("Ferriki language asset entry missing after resolution.")
        })?;
        let asset =
            decode_language_asset(&self.asset_store.read(&entry.asset_file)?).map_err(|err| {
                Error::new(
                    ErrorKind::AssetFormat,
                    format!("Failed to decode language asset `{resolved_id}`: {err}"),
                )
            })?;
        validate_format_version(
            &format!("language asset `{resolved_id}`"),
            asset.format_version,
        )?;
        let asset = Arc::new(asset);
        self.cache
            .borrow_mut()
            .insert(resolved_id.to_owned(), asset.clone());
        Ok(Some(asset))
    }
}

pub(crate) struct ThemeAssetCatalog {
    asset_store: AssetStore,
    manifest: ThemeManifest,
    entries_by_id: HashMap<String, ThemeAssetEntry>,
    cache: RefCell<HashMap<String, Arc<ThemeAsset>>>,
}

impl ThemeAssetCatalog {
    pub(crate) fn load_from_dir(asset_dir: &Path) -> Result<Self> {
        let manifest_path = asset_dir.join("manifest.fkindex");
        let manifest = decode_theme_manifest(&read_bytes(&manifest_path)?).map_err(|err| {
            Error::new(
                ErrorKind::AssetFormat,
                format!("Failed to decode theme manifest: {err}"),
            )
        })?;
        Self::from_manifest(manifest, AssetStore::Directory(asset_dir.to_path_buf()))
    }

    /// Creates a catalog from an embedded manifest and lazy asset byte map.
    pub(crate) fn from_embedded(
        manifest_bytes: &[u8],
        assets: HashMap<String, Cow<'static, [u8]>>,
    ) -> Result<Self> {
        let manifest = decode_theme_manifest(manifest_bytes).map_err(|err| {
            Error::new(
                ErrorKind::AssetFormat,
                format!("Failed to decode theme manifest: {err}"),
            )
        })?;
        Self::from_manifest(manifest, AssetStore::Embedded(assets))
    }

    fn from_manifest(manifest: ThemeManifest, asset_store: AssetStore) -> Result<Self> {
        validate_format_version("theme manifest", manifest.format_version)?;
        let mut entries_by_id = HashMap::with_capacity(manifest.entries.len());
        for entry in &manifest.entries {
            entries_by_id.insert(entry.id.clone(), entry.clone());
        }

        Ok(Self {
            asset_store,
            manifest,
            entries_by_id,
            cache: RefCell::new(HashMap::new()),
        })
    }

    pub(crate) fn manifest(&self) -> &ThemeManifest {
        &self.manifest
    }

    pub(crate) fn load_asset(&self, requested: &str) -> Result<Option<Arc<ThemeAsset>>> {
        if let Some(cached) = self.cache.borrow().get(requested) {
            return Ok(Some(cached.clone()));
        }

        let Some(entry) = self.entries_by_id.get(requested) else {
            return Ok(None);
        };
        let asset =
            decode_theme_asset(&self.asset_store.read(&entry.asset_file)?).map_err(|err| {
                Error::new(
                    ErrorKind::AssetFormat,
                    format!("Failed to decode theme asset `{requested}`: {err}"),
                )
            })?;
        validate_format_version(&format!("theme asset `{requested}`"), asset.format_version)?;
        let asset = Arc::new(asset);
        self.cache
            .borrow_mut()
            .insert(requested.to_owned(), asset.clone());
        Ok(Some(asset))
    }
}

fn read_bytes(path: &Path) -> Result<Vec<u8>> {
    fs::read(path).map_err(|err| {
        Error::new(
            ErrorKind::AssetIo,
            format!("Failed to read `{}`: {err}", path.display()),
        )
    })
}

fn validate_format_version(kind: &str, actual: u32) -> Result<()> {
    if actual == FORMAT_VERSION {
        return Ok(());
    }
    Err(Error::new(
        ErrorKind::AssetFormat,
        format!("Unsupported Ferriki {kind} format version {actual}; expected {FORMAT_VERSION}."),
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    use ferriki_asset_gen::{AssetSourceRef, generate_catalogs_from_upstream};
    use std::time::{SystemTime, UNIX_EPOCH};

    fn temp_output_dir(label: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("clock")
            .as_nanos();
        std::env::temp_dir().join(format!("ferriki-{label}-{nanos}"))
    }

    #[test]
    fn language_catalog_resolves_alias_and_caches_asset() {
        let upstream_dir = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("crates/ferriki-asset-gen/tests/fixtures/upstream/textmate-grammars-themes");
        let output_dir = temp_output_dir("language-catalog-loader");
        generate_catalogs_from_upstream(
            &upstream_dir,
            &output_dir,
            AssetSourceRef::new(
                "textmate-grammars-themes".to_owned(),
                Some("1.0.0".to_owned()),
                Some("abc123".to_owned()),
            ),
        )
        .expect("generate");

        let catalog =
            LanguageAssetCatalog::load_from_dir(&output_dir.join("languages")).expect("catalog");
        assert_eq!(catalog.resolve_id("js"), Some("javascript"));
        assert_eq!(catalog.resolve_id("source.js"), Some("javascript"));

        let first = catalog.load_asset("js").expect("asset").expect("present");
        let second = catalog
            .load_asset("javascript")
            .expect("asset")
            .expect("present");
        assert!(Arc::ptr_eq(&first, &second));
        assert_eq!(first.scope_name, "source.js");

        fs::remove_dir_all(output_dir).expect("cleanup");
    }

    #[test]
    fn language_catalog_finds_external_injections_by_target_scope() {
        let upstream_dir = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("crates/ferriki-asset-gen/tests/fixtures/upstream/textmate-grammars-themes");
        let output_dir = temp_output_dir("language-catalog-injections");
        generate_catalogs_from_upstream(
            &upstream_dir,
            &output_dir,
            AssetSourceRef::new(
                "textmate-grammars-themes".to_owned(),
                Some("1.0.0".to_owned()),
                Some("abc123".to_owned()),
            ),
        )
        .expect("generate");

        let catalog =
            LanguageAssetCatalog::load_from_dir(&output_dir.join("languages")).expect("catalog");
        let injecting = catalog
            .manifest()
            .entries
            .iter()
            .filter(|entry| {
                entry
                    .inject_to
                    .iter()
                    .any(|scope| scope == "text.html.markdown")
            })
            .collect::<Vec<_>>();

        assert_eq!(injecting.len(), 1);
        assert_eq!(injecting[0].id, "javascript");

        fs::remove_dir_all(output_dir).expect("cleanup");
    }

    #[test]
    fn theme_catalog_loads_and_caches_asset() {
        let upstream_dir = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("crates/ferriki-asset-gen/tests/fixtures/upstream/textmate-grammars-themes");
        let output_dir = temp_output_dir("theme-catalog-loader");
        generate_catalogs_from_upstream(
            &upstream_dir,
            &output_dir,
            AssetSourceRef::new(
                "textmate-grammars-themes".to_owned(),
                Some("1.0.0".to_owned()),
                Some("abc123".to_owned()),
            ),
        )
        .expect("generate");

        let catalog =
            ThemeAssetCatalog::load_from_dir(&output_dir.join("themes")).expect("catalog");
        let first = catalog
            .load_asset("vitesse-light")
            .expect("asset")
            .expect("present");
        let second = catalog
            .load_asset("vitesse-light")
            .expect("asset")
            .expect("present");
        assert!(Arc::ptr_eq(&first, &second));
        assert_eq!(first.theme_type.as_deref(), Some("light"));

        fs::remove_dir_all(output_dir).expect("cleanup");
    }

    #[test]
    fn standard_catalogs_load_both_catalogs_from_root() {
        let upstream_dir = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("crates/ferriki-asset-gen/tests/fixtures/upstream/textmate-grammars-themes");
        let output_dir = temp_output_dir("standard-asset-catalogs");
        generate_catalogs_from_upstream(
            &upstream_dir,
            &output_dir,
            AssetSourceRef::new(
                "textmate-grammars-themes".to_owned(),
                Some("1.0.0".to_owned()),
                Some("abc123".to_owned()),
            ),
        )
        .expect("generate");

        let catalogs = StandardAssetCatalogs::load_from_root(&output_dir).expect("catalogs");
        assert_eq!(catalogs.languages.resolve_id("js"), Some("javascript"));
        assert!(
            catalogs
                .themes
                .load_asset("vitesse-light")
                .expect("theme")
                .is_some()
        );

        fs::remove_dir_all(output_dir).expect("cleanup");
    }

    #[test]
    fn embedded_catalogs_work_after_the_filesystem_source_is_removed() {
        let upstream_dir = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("crates/ferriki-asset-gen/tests/fixtures/upstream/textmate-grammars-themes");
        let output_dir = temp_output_dir("embedded-catalogs");
        generate_catalogs_from_upstream(
            &upstream_dir,
            &output_dir,
            AssetSourceRef::new(
                "textmate-grammars-themes".to_owned(),
                Some("1.0.0".to_owned()),
                Some("abc123".to_owned()),
            ),
        )
        .expect("generate");

        let language_dir = output_dir.join("languages");
        let theme_dir = output_dir.join("themes");
        let language_manifest = fs::read(language_dir.join("manifest.fkindex")).expect("manifest");
        let theme_manifest = fs::read(theme_dir.join("manifest.fkindex")).expect("manifest");
        let language_entries = decode_language_manifest(&language_manifest).expect("decode");
        let theme_entries = decode_theme_manifest(&theme_manifest).expect("decode");
        let language_assets: HashMap<String, Cow<'static, [u8]>> = language_entries
            .entries
            .iter()
            .map(|entry| {
                (
                    entry.asset_file.clone(),
                    Cow::Owned(
                        fs::read(language_dir.join(&entry.asset_file)).expect("language asset"),
                    ),
                )
            })
            .collect();
        let theme_assets: HashMap<String, Cow<'static, [u8]>> = theme_entries
            .entries
            .iter()
            .map(|entry| {
                (
                    entry.asset_file.clone(),
                    Cow::Owned(fs::read(theme_dir.join(&entry.asset_file)).expect("theme asset")),
                )
            })
            .collect();

        let catalogs = StandardAssetCatalogs::from_embedded(
            &language_manifest,
            language_assets,
            &theme_manifest,
            theme_assets,
        )
        .expect("embedded catalogs");
        fs::remove_dir_all(output_dir).expect("cleanup");

        let mut highlighter = crate::Highlighter::builder()
            .with_assets(catalogs)
            .load_languages(["js"])
            .load_themes(["vitesse-light"])
            .build()
            .expect("highlighter");
        let result = highlighter
            .highlight("const x = 1;", "js", "vitesse-light")
            .expect("highlight");
        assert!(!result.tokens[0].is_empty());
    }

    #[test]
    fn missing_embedded_asset_is_a_typed_io_error() {
        let upstream_dir = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("crates/ferriki-asset-gen/tests/fixtures/upstream/textmate-grammars-themes");
        let output_dir = temp_output_dir("missing-embedded-asset");
        generate_catalogs_from_upstream(
            &upstream_dir,
            &output_dir,
            AssetSourceRef::new("textmate-grammars-themes".to_owned(), None, None),
        )
        .expect("generate");
        let language_manifest =
            fs::read(output_dir.join("languages/manifest.fkindex")).expect("manifest");
        let catalog = LanguageAssetCatalog::from_embedded(&language_manifest, HashMap::new())
            .expect("catalog");
        let error = catalog.load_asset("js").expect_err("missing asset");
        assert_eq!(error.kind(), ErrorKind::AssetIo);
        fs::remove_dir_all(output_dir).expect("cleanup");
    }

    #[test]
    fn borrowed_embedded_bytes_are_not_copied() {
        static ASSET: &[u8] = b"embedded";
        let store = AssetStore::Embedded(HashMap::from([(
            "asset.fkgram".to_owned(),
            Cow::Borrowed(ASSET),
        )]));
        let loaded = store.read("asset.fkgram").expect("borrowed asset");
        assert!(matches!(loaded, Cow::Borrowed(_)));
        assert_eq!(loaded.as_ptr(), ASSET.as_ptr());
    }

    #[test]
    fn decoded_cache_survives_catalogs_and_repairs_tampering() {
        use std::sync::atomic::{AtomicUsize, Ordering};
        struct Source {
            bytes: Vec<u8>,
            reads: Arc<AtomicUsize>,
        }
        impl AssetSource for Source {
            fn read(&self, _: &crate::AssetDigest) -> Result<Cow<'_, [u8]>> {
                self.reads.fetch_add(1, Ordering::Relaxed);
                Ok(Cow::Borrowed(&self.bytes))
            }
        }
        let raw = ferriki_textmate::parse_raw_grammar(
            r#"{"scopeName":"source.cache","patterns":[{"match":"word","name":"keyword"}]}"#,
            Some("cache.json"),
        )
        .unwrap();
        let compressed = ferriki_textmate::precompile_grammar_patterns(&raw).unwrap();
        let decoded = ferriki_textmate::decompress_precompiled_patterns(&compressed).unwrap();
        let metadata = AssetMetadata::from_release_asset(
            &serde_json::from_value(serde_json::json!({
                "sha256": crate::AssetDigest::of(&compressed).as_str(),
                "size": compressed.len(),
                "formatVersion": ferriki_textmate::PRECOMPILED_PATTERNS_VERSION,
                "decoded": {
                    "sha256": crate::AssetDigest::of(&decoded).as_str(), "size": decoded.len(),
                }
            }))
            .unwrap(),
        )
        .unwrap();
        let root = temp_output_dir("decoded-cache");
        let reads = Arc::new(AtomicUsize::new(0));
        let store = || AssetStore::Verified {
            prefix: "languages",
            metadata: Arc::new(HashMap::from([(
                "languages/cache.fkbc".into(),
                metadata.clone(),
            )])),
            source: VerifiedSource::External(Arc::new(Source {
                bytes: compressed.clone(),
                reads: Arc::clone(&reads),
            })),
            decoded_cache: Some(root.clone()),
        };
        assert_eq!(store().read("cache.fkbc").unwrap().as_ref(), decoded);
        assert_eq!(reads.load(Ordering::Relaxed), 1);
        assert!(crate::precompiled_cache::available(&root, &metadata));
        assert_eq!(store().read("cache.fkbc").unwrap().as_ref(), decoded);
        assert_eq!(
            reads.load(Ordering::Relaxed),
            1,
            "a fresh catalog needs no compressed source"
        );

        let cached = root
            .join("decoded")
            .join(metadata.decoded().unwrap().digest().as_str());
        let mut tampered = decoded.clone();
        *tampered.last_mut().unwrap() ^= 1;
        fs::write(&cached, tampered).unwrap();
        fs::OpenOptions::new()
            .write(true)
            .open(&cached)
            .unwrap()
            .set_modified(std::time::SystemTime::now() - std::time::Duration::from_secs(60))
            .unwrap();
        assert!(
            crate::precompiled_cache::available(&root, &metadata),
            "planning only checks size"
        );
        assert_eq!(store().read("cache.fkbc").unwrap().as_ref(), decoded);
        assert_eq!(
            reads.load(Ordering::Relaxed),
            2,
            "a digest failure rebuilds from verified transport"
        );
        assert_eq!(fs::read(&cached).unwrap(), decoded);
        fs::write(&cached, b"short").unwrap();
        assert!(!crate::precompiled_cache::available(&root, &metadata));
        assert_eq!(store().read("cache.fkbc").unwrap().as_ref(), decoded);

        // Failure to persist an optional cache must not break preparation.
        fs::remove_dir_all(&root).unwrap();
        fs::write(&root, b"cache root is a file").unwrap();
        assert_eq!(store().read("cache.fkbc").unwrap().as_ref(), decoded);
        fs::remove_file(root).unwrap();
    }

    #[test]
    fn verified_catalog_with_directory_source_bounds_reads_to_manifest_size() {
        let upstream_dir = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("crates/ferriki-asset-gen/tests/fixtures/upstream/textmate-grammars-themes");
        let output_dir = temp_output_dir("verified-dir-source-size");
        generate_catalogs_from_upstream(
            &upstream_dir,
            &output_dir,
            AssetSourceRef::new("textmate-grammars-themes".to_owned(), None, None),
        )
        .expect("generate");

        let language_manifest =
            fs::read(output_dir.join("languages/manifest.fkindex")).expect("language manifest");
        let theme_manifest =
            fs::read(output_dir.join("themes/manifest.fkindex")).expect("theme manifest");
        let release = ReleaseManifest::from_json(
            &fs::read_to_string(output_dir.join(ferriki_asset_gen::RELEASE_MANIFEST_FILE))
                .expect("release manifest"),
        )
        .expect("parse release");

        let cache_dir = temp_output_dir("verified-dir-source-cache");
        fs::create_dir_all(&cache_dir).expect("cache dir");
        let theme_asset = &release.assets["themes/vitesse-light.fktheme"];
        let target = cache_dir.join(&theme_asset.sha256);

        // Sparse oversized file must fail before reading/allocating based on manifest size.
        let sparse = fs::File::create(&target).expect("sparse file");
        sparse
            .set_len(theme_asset.size + 128 * 1024 * 1024)
            .expect("set_len");
        drop(sparse);
        let catalogs = StandardAssetCatalogs::from_release_manifest(
            &language_manifest,
            &theme_manifest,
            &release,
            crate::DirectoryAssetSource::new(&cache_dir),
        )
        .expect("catalogs");
        assert_eq!(
            catalogs
                .themes
                .load_asset("vitesse-light")
                .expect_err("oversized entry must fail")
                .kind(),
            ErrorKind::AssetIntegrity
        );

        // Valid exact-size file loads cleanly through the exact-size DirectoryAssetSource path.
        fs::copy(output_dir.join("themes/vitesse-light.fktheme"), &target).expect("copy theme");
        assert!(
            catalogs
                .themes
                .load_asset("vitesse-light")
                .expect("valid theme")
                .is_some()
        );

        fs::remove_dir_all(cache_dir).expect("cleanup cache");
        fs::remove_dir_all(output_dir).expect("cleanup output");
    }
}
