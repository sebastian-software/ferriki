use std::cell::RefCell;
use std::path::{Path, PathBuf};
use std::sync::Arc;

use ferriki::__private::{NodeAssetHost, NodeAssetOptions};
use napi::bindgen_prelude::{AsyncTask, Either};
use napi::{Env, Error, Result, Task};
use napi_derive::napi;

use crate::native_types::*;
use crate::{HighlighterCore, RenderOptions, TokenizeOptions};

#[napi]
pub struct FerrikiHighlighter {
    core: RefCell<HighlighterCore>,
    assets: RefCell<Option<Arc<NodeAssetHost>>>,
}

/// Plans payloads on the libuv thread pool without doing network I/O.
pub struct PlanAssetsTask {
    assets: Option<Arc<NodeAssetHost>>,
    languages: Vec<String>,
    themes: Vec<String>,
}

impl Task for PlanAssetsTask {
    type Output = Vec<AssetPlanEntry>;
    type JsValue = Vec<AssetPlanEntry>;

    fn compute(&mut self) -> Result<Self::Output> {
        match &self.assets {
            Some(assets) => Ok(native(assets.plan(&self.languages, &self.themes))?
                .into_iter()
                .map(AssetPlanEntry::from)
                .collect()),
            None => Ok(Vec::new()),
        }
    }

    fn resolve(&mut self, _env: Env, output: Self::Output) -> Result<Self::JsValue> {
        Ok(output)
    }
}

#[napi]
impl FerrikiHighlighter {
    #[napi]
    pub fn get_regex_diagnostics_json(&self) -> String {
        self.core.borrow().regex_diagnostics().to_string()
    }

    #[napi(js_name = "loadStandardTheme")]
    pub fn load_standard_theme(&self, theme_id: String) -> Result<bool> {
        native(self.core.borrow_mut().load_standard_theme(&theme_id))
    }

    #[napi(js_name = "loadStandardGrammar")]
    pub fn load_standard_grammar(&self, language: String) -> Result<Option<String>> {
        native(self.core.borrow_mut().load_standard_language(&language))
    }

    #[napi(js_name = "loadCustomGrammar")]
    pub fn load_custom_grammar(&self, registration_json: String) -> Result<Option<String>> {
        native(
            self.core
                .borrow_mut()
                .load_custom_language(&registration_json),
        )
    }

    #[napi(js_name = "loadCustomTheme")]
    pub fn load_custom_theme(&self, registration_json: String) -> Result<bool> {
        native(self.core.borrow_mut().load_custom_theme(&registration_json))
    }

    #[napi(js_name = "resolveGrammarScope")]
    pub fn resolve_grammar_scope(&self, language: String) -> Result<Option<String>> {
        native(self.core.borrow_mut().resolve_or_load_language(&language))
    }

    #[napi(js_name = "getLoadedGrammarScopes")]
    pub fn get_loaded_grammar_scopes(&self) -> Vec<String> {
        self.core.borrow().loaded_scopes()
    }

    #[napi(js_name = "getLoadedLanguages")]
    pub fn get_loaded_languages(&self) -> Vec<String> {
        self.core.borrow().loaded_languages()
    }

    #[napi(js_name = "registeredStandardLanguage")]
    pub fn registered_standard_language(&self, language: String) -> Option<String> {
        self.core
            .borrow()
            .registered_standard_language(&language)
            .map(str::to_owned)
    }

    #[napi(js_name = "getLoadedStandardLanguages")]
    pub fn get_loaded_standard_languages(&self) -> Vec<String> {
        self.core
            .borrow()
            .loaded_standard_languages()
            .map(str::to_owned)
            .collect()
    }

    #[napi(js_name = "getHtmlRenderData", ts_return_type = "HtmlRenderData")]
    pub fn get_html_render_data(
        &self,
        code: String,
        options: NativeTokenOptions,
    ) -> Result<NativeHtmlRenderData> {
        if options.continuation_state.is_none()
            && !options.capture_continuation_state.unwrap_or(false)
        {
            return Ok(self.tokenize(&code, options)?.into());
        }
        let result = self.tokenize_with_grammar_state(&code, options)?;
        Ok(result.into())
    }

    #[napi(
        js_name = "getHtmlRenderDataWithThemes",
        ts_return_type = "HtmlRenderDataWithThemes"
    )]
    pub fn get_html_render_data_with_themes(
        &self,
        code: String,
        options: NativeTokenOptions,
    ) -> Result<NativeHtmlRenderDataWithThemes> {
        Ok(self.tokenize_with_themes_with_state(&code, options)?.into())
    }

    #[napi(js_name = "codeToHtml")]
    pub fn code_to_html(&self, code: String, options: NativeHighlightOptions) -> Result<String> {
        let mut options = HighlightOptions::from(options);
        if options.render.style_mode == ferriki::StyleMode::Classes {
            options.tokenize.preserve_scope_boundaries = true;
            let tokens = native(self.core.borrow_mut().tokenize(
                &code,
                &options.language,
                &options.theme,
                &options.tokenize,
            ))?;
            return Ok(ferriki::__private::render_html_node_classes(
                &tokens,
                &options.render,
            ));
        }
        native(self.core.borrow_mut().highlight_to_html(
            &code,
            &options.language,
            &options.theme,
            &options.tokenize,
            &options.render,
        ))
    }

    /// Render class-based HTML and resolved theme CSS without transporting tokens to JS.
    #[napi(js_name = "codeToHtmlWithCss")]
    pub fn code_to_html_with_css(
        &self,
        code: String,
        options: NativeHighlightOptions,
    ) -> Result<HtmlWithCss> {
        let mut options = HighlightOptions::from(options);
        options.tokenize.preserve_scope_boundaries = true;
        options.render.style_mode = ferriki::StyleMode::Classes;
        let tokens = native(self.core.borrow_mut().tokenize(
            &code,
            &options.language,
            &options.theme,
            &options.tokenize,
        ))?;
        let rendered = ferriki::__private::render_html_with_css_node(&tokens, &options.render);
        Ok(HtmlWithCss {
            html: rendered.html,
            css: rendered.css,
        })
    }

    /// Render inline multi-theme HTML without creating JavaScript token objects.
    #[napi(js_name = "codeToHtmlWithThemes")]
    pub fn code_to_html_with_themes(
        &self,
        code: String,
        mut options: NativeHighlightOptions,
        presentation: NativeMultiRenderOptions,
    ) -> Result<String> {
        let themes = options
            .theme_entries
            .take()
            .ok_or_else(|| Error::from_reason("Multi-theme options require `themeEntries`."))?
            .into_iter()
            .map(|entry| (entry.color, entry.name))
            .collect::<Vec<_>>();
        let parsed = HighlightOptions::from(options);
        let tokens = native(self.core.borrow_mut().tokenize_with_themes(
            &code,
            &parsed.language,
            &themes,
            &parsed.tokenize,
        ))?;
        let default_color = match presentation.default_color {
            Some(Either::B(false)) => None,
            Some(Either::A(value)) => (!value.is_empty()).then_some(value),
            _ => Some("light".to_owned()),
        };
        let css_variable_prefix = presentation
            .css_variable_prefix
            .filter(|value| !value.is_empty())
            .unwrap_or_else(|| "--shiki-".to_owned());
        ferriki::__private::render_html_with_themes(
            &tokens,
            &ferriki::__private::MultiThemeRenderOptions {
                render: parsed.render,
                default_color,
                css_variable_prefix,
            },
        )
        .map_err(|reason| Error::new(napi::Status::InvalidArg, reason))
    }

    /// Highlight and decorate without transporting tokens or a tree to JS.
    #[napi(js_name = "codeToHtmlWithDecorations")]
    pub fn code_to_html_with_decorations(
        &self,
        code: String,
        options: NativeHighlightOptions,
        decorations: Vec<NativeHtmlDecoration>,
    ) -> Result<Option<String>> {
        let mut inputs = Vec::with_capacity(decorations.len());
        for decoration in decorations {
            let range = crate::decorations::range_input(decoration.range)?;
            inputs.push(ferriki::__private::HtmlDecoration {
                range,
                tag_name: decoration.tag_name,
                properties: decoration
                    .properties
                    .into_iter()
                    .map(|property| (property.name, property.value))
                    .collect(),
            });
        }
        let options = HighlightOptions::from(options);
        let tokens = native(self.core.borrow_mut().tokenize(
            &code,
            &options.language,
            &options.theme,
            &options.tokenize,
        ))?;
        ferriki::__private::render_html_with_decorations(&code, &tokens, &options.render, &inputs)
            .map_err(|reason| Error::new(napi::Status::InvalidArg, reason))
    }

    /// Plans missing standard payloads for Node to fetch and install.
    #[napi(
        js_name = "planAssets",
        ts_return_type = "Promise<Array<AssetPlanEntry>>"
    )]
    pub fn plan_assets(
        &self,
        languages: Vec<String>,
        themes: Vec<String>,
    ) -> AsyncTask<PlanAssetsTask> {
        AsyncTask::new(PlanAssetsTask {
            assets: self.assets.borrow().clone(),
            languages,
            themes,
        })
    }

    #[napi(js_name = "assetCacheDir")]
    pub fn asset_cache_dir(&self) -> Option<String> {
        self.assets
            .borrow()
            .as_ref()
            .map(|assets| assets.cache_dir().to_string_lossy().into_owned())
    }

    #[napi(js_name = "isStandardLanguageReady")]
    pub fn is_standard_language_ready(&self, language: String) -> bool {
        self.core.borrow().is_standard_language_ready(&language)
    }

    #[napi(js_name = "evictVerifiedAssets")]
    pub fn evict_verified_assets(&self, languages: Vec<String>, themes: Vec<String>) {
        if let Some(assets) = self.assets.borrow().as_ref() {
            for language in &languages {
                assets.evict_verified_language(language);
            }
            for theme in &themes {
                assets.evict_verified_theme(theme);
            }
        }
    }

    #[napi]
    pub fn dispose(&self) {
        self.core.borrow_mut().dispose();
        if let Some(assets) = self.assets.borrow_mut().take() {
            assets.close_verified_cache();
        }
    }
}

impl FerrikiHighlighter {
    pub(crate) fn tokenize(
        &self,
        code: &str,
        options: NativeTokenOptions,
    ) -> Result<ferriki::HighlightTokensResult> {
        let options = HighlightOptions::from(NativeHighlightOptions::from(options));
        native(self.core.borrow_mut().tokenize(
            code,
            &options.language,
            &options.theme,
            &options.tokenize,
        ))
    }

    fn tokenize_with_grammar_state(
        &self,
        code: &str,
        options: NativeTokenOptions,
    ) -> Result<(ferriki::HighlightTokensResult, Option<String>)> {
        let continuation_state = options.continuation_state.clone();
        let capture_continuation_state = options.capture_continuation_state.unwrap_or(false);
        let options = HighlightOptions::from(NativeHighlightOptions::from(options));
        native(self.core.borrow_mut().tokenize_with_grammar_state(
            code,
            &options.language,
            &options.theme,
            &options.tokenize,
            continuation_state.as_deref(),
            capture_continuation_state,
        ))
    }

    pub(crate) fn tokenize_with_themes(
        &self,
        code: &str,
        options: NativeTokenOptions,
    ) -> Result<ferriki::HighlightTokensWithThemesResult> {
        self.tokenize_with_themes_with_state(code, options)
            .map(|(result, _)| result)
    }

    fn tokenize_with_themes_with_state(
        &self,
        code: &str,
        options: NativeTokenOptions,
    ) -> Result<(ferriki::HighlightTokensWithThemesResult, Option<String>)> {
        let continuation_state = options.continuation_state.clone();
        let capture_continuation_state = options.capture_continuation_state.unwrap_or(false);
        let themes = options
            .theme_entries
            .as_ref()
            .ok_or_else(|| Error::from_reason("Multi-theme options require `themeEntries`."))?
            .iter()
            .map(|entry| (entry.color.clone(), entry.name.clone()))
            .collect::<Vec<_>>();
        let options = HighlightOptions::from(NativeHighlightOptions::from(options));
        native(
            self.core
                .borrow_mut()
                .tokenize_with_grammar_state_and_themes(
                    code,
                    &options.language,
                    &themes,
                    &options.tokenize,
                    continuation_state.as_deref(),
                    capture_continuation_state,
                ),
        )
    }
}

#[napi(js_name = "createHighlighter")]
pub fn create_highlighter(options: NativeHighlighterOptions) -> Result<FerrikiHighlighter> {
    let regex_mode = match options.regex_mode.as_deref() {
        None => ferriki::RegexMode::from_prefilter(options.regex_prefilter.unwrap_or(true)),
        Some("off") => ferriki::RegexMode::Off,
        Some("auto") => ferriki::RegexMode::Auto,
        Some("eager") => ferriki::RegexMode::Eager,
        Some("prepared") => ferriki::RegexMode::Prepared,
        Some(_) => return Err(Error::from_reason("Unknown regex mode")),
    };
    let Some(root) = options.standard_asset_root else {
        return Ok(FerrikiHighlighter {
            core: RefCell::new(native(HighlighterCore::new_with_regex_mode(regex_mode))?),
            assets: RefCell::new(None),
        });
    };
    let options = options.assets.unwrap_or_default();
    let assets = Arc::new(native(NodeAssetHost::from_root(
        Path::new(&root),
        &NodeAssetOptions {
            regex_prefilter: None,
            regex_mode: Some(regex_mode),
            remote: options.remote,
            base_url: options.base_url,
            cache_dir: options.cache_dir.map(PathBuf::from),
        },
    ))?);
    let core = native(HighlighterCore::with_assets_and_regex_mode(
        native(assets.catalogs())?,
        regex_mode,
    ))?;
    Ok(FerrikiHighlighter {
        core: RefCell::new(core),
        assets: RefCell::new(Some(assets)),
    })
}

fn native<T>(result: ferriki::Result<T>) -> Result<T> {
    result.map_err(|error| Error::from_reason(error.to_string()))
}

struct HighlightOptions {
    language: String,
    theme: String,
    tokenize: TokenizeOptions,
    render: RenderOptions,
}

impl From<NativeHighlightOptions> for HighlightOptions {
    fn from(options: NativeHighlightOptions) -> Self {
        let include_token_type =
            matches!(&options.include_explanation, Some(Either::A(value)) if value == "tokenType");
        let include_scopes = matches!(&options.include_explanation, Some(Either::B(true)))
            || matches!(&options.include_explanation, Some(Either::A(value)) if value == "scopeName");
        let root_style = match &options.root_style {
            Some(Either::A(value)) => Some(value.clone()),
            _ => None,
        };
        let include_root_style = !matches!(options.root_style, Some(Either::B(false)));
        let tabindex = match options.tabindex {
            Some(Either::A(value)) => Some(value),
            Some(Either::B(false)) => None,
            _ => Some("0".to_owned()),
        };
        // The facade validates numbers; fractional limits historically use defaults.
        let limit = |value: Option<f64>, default: u64| {
            value
                .filter(|v| v.is_finite() && *v >= 0.0 && v.fract() == 0.0 && *v < u64::MAX as f64)
                .map_or(default, |v| v as u64)
        };
        let style_mode = if options.style_mode.as_deref() == Some("classes") {
            ferriki::StyleMode::Classes
        } else {
            ferriki::StyleMode::Inline
        };
        Self {
            language: options.lang,
            theme: options.theme,
            tokenize: TokenizeOptions::default()
                .with_time_limit_millis(limit(options.tokenize_time_limit, 500))
                .with_max_line_length(
                    usize::try_from(limit(options.tokenize_max_line_length, 0)).unwrap_or(0),
                )
                .with_include_token_type(include_token_type)
                .with_include_scopes(include_scopes)
                .with_preserve_scope_boundaries(
                    style_mode == ferriki::StyleMode::Classes
                        || options.preserve_scope_boundaries == Some(true),
                ),
            render: RenderOptions::default()
                .with_style_mode(style_mode)
                .with_merge_whitespaces(options.merge_whitespaces.unwrap_or(true))
                .with_merge_same_style_tokens(options.merge_same_style_tokens.unwrap_or(false))
                .with_root_style(root_style)
                .with_include_root_style(include_root_style)
                .with_tabindex(tabindex),
        }
    }
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;
    use serde_json::Value;

    /// Seeds a digest-addressed cache from the repository payloads once, so the
    /// tests never download and never touch the user's cache.
    fn test_cache(root: &Path) -> PathBuf {
        static CACHE: std::sync::OnceLock<PathBuf> = std::sync::OnceLock::new();
        CACHE
            .get_or_init(|| {
                let cache = std::env::temp_dir()
                    .join(format!("ferriki-core-test-cache-{}", std::process::id()));
                std::fs::create_dir_all(&cache).expect("cache directory");
                let release: Value = serde_json::from_str(
                    &std::fs::read_to_string(root.join("release-manifest.json"))
                        .expect("release manifest"),
                )
                .expect("release manifest json");
                for (path, asset) in release["assets"].as_object().expect("assets") {
                    let digest = asset["sha256"].as_str().expect("digest");
                    std::fs::copy(root.join(path), cache.join(digest)).expect("seed payload");
                }
                cache
            })
            .clone()
    }

    pub(crate) fn standard_highlighter() -> FerrikiHighlighter {
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../assets/standard");
        let cache = test_cache(&root);
        create_highlighter(NativeHighlighterOptions {
            standard_asset_root: Some(root.display().to_string()),
            assets: Some(NativeAssetOptions {
                remote: Some(false),
                cache_dir: Some(cache.display().to_string()),
                ..Default::default()
            }),
            ..Default::default()
        })
        .expect("highlighter")
    }

    #[test]
    fn napi_surface_returns_private_html_render_data_and_html() {
        let highlighter = standard_highlighter();
        let options = NativeHighlightOptions {
            lang: "javascript".into(),
            theme: "nord".into(),
            include_explanation: Some(Either::A("tokenType".into())),
            tokenize_time_limit: Some(0.0),
            ..Default::default()
        };
        let tokens = highlighter
            .get_html_render_data("const x = 1".into(), options.clone().into())
            .expect("tokens");
        let html = highlighter
            .code_to_html("const x = 1".into(), options)
            .expect("html");
        assert_eq!(tokens.result.theme_name, "nord");
        assert!(tokens.result.tokens[0][0].token_type.is_some());
        assert!(html.starts_with("<pre class=\"shiki nord\""));
    }

    #[test]
    fn declarative_render_returns_html_and_preserves_utf16_fallback_and_usage_errors() {
        let highlighter = standard_highlighter();
        let options = NativeHighlightOptions {
            lang: "text".into(),
            theme: "nord".into(),
            ..Default::default()
        };
        let item = |start, end| NativeHtmlDecoration {
            range: crate::decorations::NativeDecorationRange {
                start_offset: Some(start),
                start_line: None,
                start_character: None,
                end_offset: Some(end),
                end_line: None,
                end_character: None,
                always_wrap: false,
            },
            tag_name: "span".into(),
            properties: vec![NativeHtmlAttribute {
                name: "class".into(),
                value: "mark".into(),
            }],
        };
        let html = highlighter
            .code_to_html_with_decorations("alpha".into(), options.clone(), vec![item(1.0, 4.0)])
            .unwrap()
            .unwrap();
        assert!(html.contains("<span class=\"mark\">lph</span>"));
        assert!(
            highlighter
                .code_to_html_with_decorations("a😀z".into(), options.clone(), vec![item(2.0, 3.0)])
                .unwrap()
                .is_none()
        );
        let error = highlighter
            .code_to_html_with_decorations("alpha".into(), options, vec![item(4.0, 1.0)])
            .unwrap_err();
        assert_eq!(error.status, napi::Status::InvalidArg);
    }

    #[test]
    fn parses_render_controls_from_shiki_options() {
        let options = HighlightOptions::from(NativeHighlightOptions {
            lang: "js".into(),
            theme: "nord".into(),
            root_style: Some(Either::B(false)),
            tabindex: Some(Either::A("-1".into())),
            merge_whitespaces: Some(false),
            tokenize_time_limit: Some(42.0),
            ..Default::default()
        });
        assert!(!options.render.include_root_style);
        assert_eq!(options.render.tabindex.as_deref(), Some("-1"));
        assert!(!options.render.merge_whitespaces);
        assert_eq!(options.tokenize.time_limit_millis, 42);
    }

    #[test]
    fn emits_aligned_multi_theme_tokens_from_one_grammar_pass() {
        let highlighter = standard_highlighter();
        let options = NativeHighlightOptions {
            lang: "javascript".into(),
            theme: "vitesse-light".into(),
            theme_entries: Some(vec![
                ThemeEntry {
                    color: "light".into(),
                    name: "vitesse-light".into(),
                },
                ThemeEntry {
                    color: "dark".into(),
                    name: "nord".into(),
                },
            ]),
            tokenize_time_limit: Some(0.0),
            ..Default::default()
        };
        let result = highlighter
            .get_html_render_data_with_themes("const x = 1".into(), options.into())
            .expect("tokens");
        assert_eq!(result.result.themes.len(), 2);
        assert_eq!(result.result.tokens[0][0].content, "const");
        let variants = &result.result.tokens[0][0].variants;
        assert_eq!(
            variants.keys().map(String::as_str).collect::<Vec<_>>(),
            ["dark", "light"]
        );
        assert!(variants.values().all(|style| style.color.is_some()));
    }
    #[test]
    fn typed_options_preserve_explanations_styles_and_numeric_fallbacks() {
        for (explanation, token_type, scopes) in [
            (Either::A("tokenType".into()), true, false),
            (Either::A("scopeName".into()), false, true),
            (Either::B(true), false, true),
            (Either::B(false), false, false),
        ] {
            let options = HighlightOptions::from(NativeHighlightOptions {
                lang: "text".into(),
                theme: "test".into(),
                include_explanation: Some(explanation),
                root_style: Some(Either::A("color:red".into())),
                style_mode: Some("classes".into()),
                tokenize_time_limit: Some(1.5),
                tokenize_max_line_length: Some(-1.0),
                merge_same_style_tokens: Some(true),
                ..Default::default()
            });
            assert_eq!(options.tokenize.include_token_type, token_type);
            assert_eq!(options.tokenize.include_scopes, scopes);
            assert!(options.tokenize.preserve_scope_boundaries);
            assert_eq!(options.tokenize.time_limit_millis, 500);
            assert_eq!(options.tokenize.max_line_length, 0);
            assert_eq!(options.render.root_style.as_deref(), Some("color:red"));
            assert!(options.render.include_root_style);
            assert!(options.render.merge_same_style_tokens);
            assert_eq!(options.render.tabindex.as_deref(), Some("0"));
        }
    }

    #[test]
    fn private_presentation_preparation_retains_inline_scope_boundaries() {
        let options = HighlightOptions::from(NativeHighlightOptions {
            lang: "text".into(),
            theme: "test".into(),
            style_mode: Some("inline".into()),
            preserve_scope_boundaries: Some(true),
            ..Default::default()
        });
        assert!(options.tokenize.preserve_scope_boundaries);

        let ordinary = HighlightOptions::from(NativeHighlightOptions::default());
        assert!(!ordinary.tokenize.preserve_scope_boundaries);
    }

    #[test]
    fn loads_standard_and_custom_assets_through_the_binding_methods() {
        let highlighter = standard_highlighter();
        assert!(
            highlighter
                .load_standard_theme("nord".into())
                .expect("theme")
        );
        assert_eq!(
            highlighter
                .load_standard_grammar("js".into())
                .expect("grammar")
                .as_deref(),
            Some("source.js")
        );
        assert_eq!(
            highlighter
                .resolve_grammar_scope("javascript".into())
                .expect("scope")
                .as_deref(),
            Some("source.js")
        );
        assert!(
            highlighter
                .get_loaded_grammar_scopes()
                .contains(&"source.js".to_owned())
        );
        assert!(
            highlighter
                .get_loaded_languages()
                .contains(&"javascript".to_owned())
        );
        assert!(highlighter.asset_cache_dir().is_some());

        let grammar = r#"{"name":"mini","scopeName":"source.mini","patterns":[{"match":"x","name":"keyword.x"}]}"#;
        let theme = r##"{"name":"mini-theme","type":"dark","fg":"#ffffff","bg":"#000000","settings":[{"scope":"keyword","settings":{"foreground":"#ff0000"}}]}"##;
        assert!(
            highlighter
                .load_custom_grammar(grammar.into())
                .expect("custom grammar")
                .is_some()
        );
        assert!(
            highlighter
                .load_custom_theme(theme.into())
                .expect("custom theme")
        );
        let tokens = highlighter
            .get_html_render_data(
                "x y".into(),
                NativeTokenOptions {
                    lang: "mini".into(),
                    theme: "mini-theme".into(),
                    ..Default::default()
                },
            )
            .expect("custom tokens");
        assert_eq!(tokens.result.tokens[0][0].content, "x");
        assert_ne!(
            tokens.result.tokens[0][0].color,
            tokens.result.tokens[0][1].color
        );
        assert!(highlighter.load_custom_grammar("[]".into()).is_err());

        highlighter.dispose();
        assert!(highlighter.get_loaded_languages().is_empty());
        assert!(highlighter.asset_cache_dir().is_none());
        // Calling dispose again is idempotent.
        highlighter.dispose();
        assert!(highlighter.asset_cache_dir().is_none());
        let bare = create_highlighter(NativeHighlighterOptions::default()).expect("bare");
        assert!(bare.asset_cache_dir().is_none());
    }

    #[test]
    fn async_asset_task_returns_typed_missing_payloads_and_empty_local_plans() {
        let mut local = PlanAssetsTask {
            assets: None,
            languages: vec!["js".into()],
            themes: vec![],
        };
        assert!(local.compute().expect("local plan").is_empty());
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../assets/standard");
        let cache = std::env::temp_dir().join(format!("ferriki-typed-plan-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&cache);
        let planned_root = cache.join("catalogs");
        for relative in ["languages/manifest.fkindex", "themes/manifest.fkindex"] {
            let destination = planned_root.join(relative);
            std::fs::create_dir_all(destination.parent().expect("parent")).expect("catalog dir");
            std::fs::copy(root.join(relative), destination).expect("catalog");
        }
        let mut release: Value = serde_json::from_slice(
            &std::fs::read(root.join("release-manifest.json")).expect("release"),
        )
        .expect("manifest");
        release["commit"] = Value::String("0123456789abcdef0123456789abcdef01234567".into());
        std::fs::write(
            planned_root.join("release-manifest.json"),
            serde_json::to_vec(&release).expect("manifest bytes"),
        )
        .expect("write manifest");
        let assets = Arc::new(
            NodeAssetHost::from_root(
                &planned_root,
                &NodeAssetOptions {
                    regex_prefilter: None,
                    regex_mode: None,
                    remote: Some(true),
                    cache_dir: Some(cache.clone()),
                    base_url: Some("https://example.test/assets".into()),
                },
            )
            .expect("host"),
        );
        let mut task = PlanAssetsTask {
            assets: Some(assets),
            languages: vec!["javascript".into()],
            themes: vec!["nord".into()],
        };
        let plan = task.compute().expect("typed plan");
        assert!(!plan.is_empty());
        for asset in plan {
            assert!(!asset.path.is_empty());
            assert_eq!(asset.digest.len(), 64);
            assert!(asset.size > 0.0);
            assert!(asset.url.starts_with("https://example.test/assets/"));
        }
        let _ = std::fs::remove_dir_all(cache);
    }

    #[test]
    fn batch_load_preserves_staged_dependency_sidecar_until_batch_eviction() {
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../assets/standard");
        let cache =
            std::env::temp_dir().join(format!("ferriki-batch-dep-sidecar-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&cache);
        let planned_root = cache.join("catalogs");
        for relative in ["languages/manifest.fkindex", "themes/manifest.fkindex"] {
            let destination = planned_root.join(relative);
            std::fs::create_dir_all(destination.parent().expect("parent")).expect("catalog dir");
            std::fs::copy(root.join(relative), destination).expect("catalog");
        }
        let mut release: Value = serde_json::from_slice(
            &std::fs::read(root.join("release-manifest.json")).expect("release"),
        )
        .expect("manifest");
        release["commit"] = Value::String("0123456789abcdef0123456789abcdef01234567".into());
        std::fs::write(
            planned_root.join("release-manifest.json"),
            serde_json::to_vec(&release).expect("manifest bytes"),
        )
        .expect("write manifest");

        // Seed every standard grammar and sidecar except `vue.fkbc`, so loading
        // `vue` first does not consume `typescript.fkbc` via delegation while
        // `typescript` and its embedded sidecars are all staged in memory.
        let assets_map = release["assets"].as_object().expect("assets map");
        for (path, entry) in assets_map {
            if path.ends_with(".fkgram")
                || (path.ends_with(".fkbc") && path != "languages/vue.fkbc")
            {
                let src = root.join(path);
                if src.exists() {
                    let sha = entry["sha256"].as_str().expect("sha256");
                    std::fs::copy(&src, cache.join(sha)).expect("seed cache entry");
                }
            }
        }
        let ts_sidecar_sha = assets_map["languages/typescript.fkbc"]["sha256"]
            .as_str()
            .expect("ts sidecar sha256")
            .to_owned();

        let highlighter = create_highlighter(NativeHighlighterOptions {
            standard_asset_root: Some(planned_root.to_string_lossy().into_owned()),
            assets: Some(NativeAssetOptions {
                remote: Some(true),
                base_url: Some("https://example.test/assets".into()),
                cache_dir: Some(cache.to_string_lossy().into_owned()),
            }),
            regex_prefilter: None,
            regex_mode: Some("prepared".into()),
        })
        .expect("highlighter");

        // Plan the batch `["vue", "typescript"]`, staging verified cache hits
        // including `typescript.fkbc`.
        let planned = highlighter
            .assets
            .borrow()
            .as_ref()
            .expect("node assets")
            .plan(&["vue".into(), "typescript".into()], &[])
            .expect("plan batch");
        assert!(
            planned
                .iter()
                .any(|entry| entry.path == "languages/vue.fkbc"),
            "vue.fkbc should be reported missing while cached assets are staged"
        );

        // Remove typescript.fkbc from disk so loading typescript succeeds with
        // prepared sidecar ONLY if loading vue kept the staged verified bytes.
        std::fs::remove_file(cache.join(&ts_sidecar_sha)).expect("remove disk ts sidecar");

        assert!(
            highlighter
                .load_standard_grammar("vue".into())
                .expect("load vue")
                .is_some()
        );
        assert!(
            highlighter
                .load_standard_grammar("typescript".into())
                .expect("load typescript")
                .is_some()
        );
        assert!(
            highlighter.is_standard_language_ready("typescript".into()),
            "loading vue before typescript must not evict staged typescript.fkbc before typescript loads"
        );

        highlighter.evict_verified_assets(vec!["vue".into(), "typescript".into()], vec![]);
        let _ = std::fs::remove_dir_all(cache);
    }

    #[test]
    fn dispose_releases_asset_host_immediately() {
        let highlighter = standard_highlighter();
        assert!(highlighter.asset_cache_dir().is_some());
        let weak = Arc::downgrade(
            highlighter
                .assets
                .borrow()
                .as_ref()
                .expect("asset host should be present before dispose"),
        );
        assert!(weak.upgrade().is_some());

        highlighter.dispose();

        assert!(highlighter.assets.borrow().is_none());
        assert!(highlighter.asset_cache_dir().is_none());
        assert!(
            weak.upgrade().is_none(),
            "NodeAssetHost should be dropped immediately on dispose()"
        );
        // Second dispose remains idempotent.
        highlighter.dispose();
        assert!(highlighter.assets.borrow().is_none());
    }

    #[test]
    fn native_code_to_html_with_css_and_class_mode_match_node_contract() {
        let highlighter = create_highlighter(NativeHighlighterOptions::default()).expect("bare");
        highlighter
            .load_custom_grammar(
                r#"{
                    "name": "cls-probe",
                    "scopeName": "source.cls",
                    "patterns": [
                        { "match": "kw", "name": "keyword.control.cls" }
                    ]
                }"#
                .into(),
            )
            .expect("grammar");
        highlighter
            .load_custom_theme(
                r##"{
                    "name": "cls-theme",
                    "type": "dark",
                    "fg": "#D8DEE9",
                    "bg": "#2E3440",
                    "settings": [
                        { "scope": "keyword.control", "settings": { "foreground": "#81A1C1", "fontStyle": "bold" } }
                    ]
                }"##
                .into(),
            )
            .expect("theme");

        assert_eq!(
            highlighter
                .resolve_grammar_scope("cls-probe".into())
                .expect("resolve")
                .as_deref(),
            Some("source.cls")
        );

        let options = NativeHighlightOptions {
            lang: "cls-probe".into(),
            theme: "cls-theme".into(),
            style_mode: Some("classes".into()),
            root_style: Some(Either::A(String::new())),
            ..Default::default()
        };
        let with_css = highlighter
            .code_to_html_with_css("kw <x>".into(), options.clone())
            .expect("html with css");
        let html_only = highlighter
            .code_to_html("kw <x>".into(), options)
            .expect("html only");

        assert_eq!(with_css.html, html_only);
        assert!(
            with_css
                .html
                .starts_with("<pre class=\"ferriki cls-theme ferriki-style-")
        );
        assert!(with_css.html.contains("exact-keyword-control-cls"));
        assert!(with_css.html.contains("&#x3C;x>"));
        assert!(!with_css.html.contains(" style="));
        assert!(
            with_css
                .css
                .contains("{background-color:#2E3440;color:#D8DEE9}")
        );
        assert!(
            with_css.css.contains(
                "{color:#81A1C1;font-style:normal;font-weight:bold;text-decoration:none}"
            )
        );
        assert!(
            with_css.css.contains(
                "{color:#D8DEE9;font-style:normal;font-weight:normal;text-decoration:none}"
            )
        );
    }
}
