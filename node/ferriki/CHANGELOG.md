# Changelog

## [1.5.0](https://github.com/sebastian-software/ferriki/compare/v1.4.2...v1.5.0) (2026-12-19)


### Features

* **grammars:** highlight Ferromark syntax in standard Markdown ([#437](https://github.com/sebastian-software/ferriki/issues/437)) ([295c7df](https://github.com/sebastian-software/ferriki/commit/295c7df6cfd44fd0dd987d35a48417df85a6d3e1))
* **homepage:** follow Ferriki from plain code to a finished proof ([#429](https://github.com/sebastian-software/ferriki/issues/429)) ([5baebc3](https://github.com/sebastian-software/ferriki/commit/5baebc35671308ee9aed77c2bbedb7087842cf69))
* use app-tracking for asset downloads and opt-in usage reports ([#436](https://github.com/sebastian-software/ferriki/issues/436)) ([4427a42](https://github.com/sebastian-software/ferriki/commit/4427a425dcb306896d6afbeed92be1c89f9fc018))


### Bug Fixes

* **grammars:** read Styled Components from Open VSX ([#425](https://github.com/sebastian-software/ferriki/issues/425)) ([17e8106](https://github.com/sebastian-software/ferriki/commit/17e8106eeb0b72e86ff61f341543188bc9dbfe90))

## [1.4.2](https://github.com/sebastian-software/ferriki/compare/v1.4.1...v1.4.2) (2026-12-07)


### Bug Fixes

* **ci:** restore grammar updates from pinned public sources ([#419](https://github.com/sebastian-software/ferriki/issues/419)) ([d9e5f5c](https://github.com/sebastian-software/ferriki/commit/d9e5f5c26b663396b25a5931bcb1853fdb48f443))
* **deps:** refresh Rust crate lockfiles ([#422](https://github.com/sebastian-software/ferriki/issues/422)) ([726e57c](https://github.com/sebastian-software/ferriki/commit/726e57c7dfcbcdc08f92a35f00c24eaa7543aab0))
* **deps:** refresh the homepage build and check stack ([#424](https://github.com/sebastian-software/ferriki/issues/424)) ([656db09](https://github.com/sebastian-software/ferriki/commit/656db098a115a906bab5126ec3feecca127afe21))
* **deps:** refresh the Node workspace dependencies ([#423](https://github.com/sebastian-software/ferriki/issues/423)) ([88cbcb2](https://github.com/sebastian-software/ferriki/commit/88cbcb207704a04ccf8a294e23eed7c619782e32))

## [1.4.1](https://github.com/sebastian-software/ferriki/compare/v1.4.0...v1.4.1) (2026-11-27)


### Bug Fixes

* **assets:** harden asset downloads, cache writes, and grammar importer ([#401](https://github.com/sebastian-software/ferriki/issues/401)) ([16ea6b4](https://github.com/sebastian-software/ferriki/commit/16ea6b4359758d7e795f7c567c3c5eb91fecffbd))
* bound parser/selector recursion, propagate tokenizeTimeLimit, and stream-cap Zstd archives ([#404](https://github.com/sebastian-software/ferriki/issues/404)) ([ede4a01](https://github.com/sebastian-software/ferriki/commit/ede4a013667b4e484b187af31baf4839b7681bf3))
* enforce bitfield bounds in EncodedTokenAttributes/ColorMap and bounds-check decoration planning ([#405](https://github.com/sebastian-software/ferriki/issues/405)) ([f2f0a22](https://github.com/sebastian-software/ferriki/commit/f2f0a220e560ff7e9a20398f6c287a548c924cbd))
* **lifecycle:** clean up Vite HMR caches, highlighter disposal, and web-component state ([#411](https://github.com/sebastian-software/ferriki/issues/411)) ([b6df1e3](https://github.com/sebastian-software/ferriki/commit/b6df1e3c9f8b0bdfdb2ef3d004f9de1d100ddc12))
* **release:** accept the decoded asset cache ([#378](https://github.com/sebastian-software/ferriki/issues/378)) ([533929f](https://github.com/sebastian-software/ferriki/commit/533929f8fec9c118a21cf7a3aa607055bb5b8572))
* **security:** harden CSS/HTML/Shadow DOM rendering against XSS and injection ([#410](https://github.com/sebastian-software/ferriki/issues/410)) ([69aa61d](https://github.com/sebastian-software/ferriki/commit/69aa61dbeccebafea3e410124da683696538f4d4))
* **textmate:** prevent crashes, OOM, and stack overflows on adversarial inputs ([#400](https://github.com/sebastian-software/ferriki/issues/400)) ([45ef11f](https://github.com/sebastian-software/ferriki/commit/45ef11fe367ab100c41c95e9b3764e4e40aca1ef))


### Performance Improvements

* **assets:** eliminate double verification reads and parallelize cold startup ([#409](https://github.com/sebastian-software/ferriki/issues/409)) ([91f41b7](https://github.com/sebastian-software/ferriki/commit/91f41b7f6e5544176abe076733e079ff042ce6c7))
* eliminate quadratic scope scans, cache compiled themes, and tokenize multi-theme in one pass ([#403](https://github.com/sebastian-software/ferriki/issues/403)) ([e08ff1c](https://github.com/sebastian-software/ferriki/commit/e08ff1c3ffba0ee534288063f74857c01eac8804))
* **node:** optimize Vite CSS/block caching, web-component stylesheets, and JS facade ([#414](https://github.com/sebastian-software/ferriki/issues/414)) ([9449795](https://github.com/sebastian-software/ferriki/commit/94497958e68c40e0f3333165a8ed7a5c34ccc43e))
* **render:** optimize Rust HTML/CSS rendering, N-API DTOs, and Node class fast path ([#413](https://github.com/sebastian-software/ferriki/issues/413)) ([a1c0d82](https://github.com/sebastian-software/ferriki/commit/a1c0d828939254446b479a96a37f04a068f32c49))
* **textmate:** optimize tokenizer hot loop and scope-stack transitions ([#407](https://github.com/sebastian-software/ferriki/issues/407)) ([221cc9b](https://github.com/sebastian-software/ferriki/commit/221cc9b47462510438cb85281b6a3a37ff1f3f02))

## [1.4.0](https://github.com/sebastian-software/ferriki/compare/v1.3.0...v1.4.0) (2026-11-23)


### Features

* GitHub as the header's mark, on Ardo 6.4 ([#356](https://github.com/sebastian-software/ferriki/issues/356)) ([64a87c8](https://github.com/sebastian-software/ferriki/commit/64a87c836bd9bc2978c1c838cd2f22397e8f1bcf))
* **grammars:** highlight gettext, FCL and additional Mermaid diagrams ([#377](https://github.com/sebastian-software/ferriki/issues/377)) ([18de34a](https://github.com/sebastian-software/ferriki/commit/18de34a04fcf0f678dc41a3e35a27b43dc0879b4))
* **grammars:** highlight Mermaid source ([#375](https://github.com/sebastian-software/ferriki/issues/375)) ([cf7d64a](https://github.com/sebastian-software/ferriki/commit/cf7d64a5c82499c3c6629e09bcb159692e9e1148))
* **homepage:** adopt the Monografie page system ([04592d3](https://github.com/sebastian-software/ferriki/commit/04592d31cb1858bb587f521e9457b25b5673b4d7))
* **homepage:** adopt the Monografie page system ([b206149](https://github.com/sebastian-software/ferriki/commit/b2061499b86e484f7d15643f76176c31b64c1eb5))
* **homepage:** adopt the shared Ferra product design ([f59fc8b](https://github.com/sebastian-software/ferriki/commit/f59fc8b397eaa81738aef4ca826b087237e6f37f))
* **homepage:** adopt the shared Ferra product design ([aa0ef9a](https://github.com/sebastian-software/ferriki/commit/aa0ef9a75f334282151d2fac2698d46b116ddead))
* **homepage:** show documentation sections in the Ferra section rail ([09ed54e](https://github.com/sebastian-software/ferriki/commit/09ed54e1a87121b88843dad6ac43f43957e22ead))
* **homepage:** show documentation sections in the Ferra section rail ([97ea2dd](https://github.com/sebastian-software/ferriki/commit/97ea2dd1dc9009cea48abb179820e059169f90ea))
* support protected standard asset downloads ([#376](https://github.com/sebastian-software/ferriki/issues/376)) ([9a33e79](https://github.com/sebastian-software/ferriki/commit/9a33e79079c1f06273d410b9e84a78369f5350ba))


### Bug Fixes

* **homepage:** bound search hints on compact screens ([7eb72df](https://github.com/sebastian-software/ferriki/commit/7eb72df7939fe47bfd71bf267179598954206f15))
* **homepage:** pin ferramenta-family with the Monografie fixes ([bb346ab](https://github.com/sebastian-software/ferriki/commit/bb346ab6f8272dc3cd4ab8ef57495afe4084480e))
* **homepage:** pin ferramenta-family with the Monografie fixes ([0e8f941](https://github.com/sebastian-software/ferriki/commit/0e8f9413a70329901879d87125fc763a49a288d7))
* **homepage:** render the build-time sample in the page's light theme ([e6d3513](https://github.com/sebastian-software/ferriki/commit/e6d35139cef1e9eeed31c5405a51dabe447cd03b))
* **homepage:** resolve the shared theme with pnpm 12 ([30d7ff0](https://github.com/sebastian-software/ferriki/commit/30d7ff0bdb2718780b89672dc607fc01584e5674))
* **node:** use symlink-safe shared native CLI ([51b4997](https://github.com/sebastian-software/ferriki/commit/51b49975dead9851a8a6bb62a498f00c4926109d))
* recover from transient asset download failures ([#366](https://github.com/sebastian-software/ferriki/issues/366)) ([2c3132b](https://github.com/sebastian-software/ferriki/commit/2c3132bc89e9922625937442fb57bfd5d4e5416e))
* recover highlighting after singleton disposal ([#370](https://github.com/sebastian-software/ferriki/issues/370)) ([84dae09](https://github.com/sebastian-software/ferriki/commit/84dae090f11a025cf831c88b8831d62e7ee09ca4))
* retain trailing carriage returns in decoration coordinates ([#373](https://github.com/sebastian-software/ferriki/issues/373)) ([d01d9ec](https://github.com/sebastian-software/ferriki/commit/d01d9eca24643b28d916361538dc87353a02ab10))
* **site:** adopt compact code blocks and unframed docs ([#345](https://github.com/sebastian-software/ferriki/issues/345)) ([f588598](https://github.com/sebastian-software/ferriki/commit/f58859846e5119222a788f3d44141072758f9611))
* **site:** use compact shared card footers ([f1fcba2](https://github.com/sebastian-software/ferriki/commit/f1fcba2cce26eec7dbdc9c2609af04c82fb92b38))
* **site:** use compact shared card footers ([5aae126](https://github.com/sebastian-software/ferriki/commit/5aae1267f5a39de27cc1076cfa0fb1bb3387aec5))


### Performance Improvements

* avoid rescanning multi-theme token lines ([#371](https://github.com/sebastian-software/ferriki/issues/371)) ([e6d6aca](https://github.com/sebastian-software/ferriki/commit/e6d6aca15cca1efeec2e693c0b244409fc383a97))

## [1.3.0](https://github.com/sebastian-software/ferriki/compare/v1.2.0...v1.3.0) (2026-10-27)


### Features

* **assets:** delegate prepared scanners across language packages ([9e3b52c](https://github.com/sebastian-software/ferriki/commit/9e3b52c813039fff9114bd7e4b864f74c9c62213))
* benchmark source and prepared regex modes independently ([#332](https://github.com/sebastian-software/ferriki/issues/332)) ([9220ea3](https://github.com/sebastian-software/ferriki/commit/9220ea3c1d5787746faeca039544fe020527bfe6))


### Bug Fixes

* **benchmarks:** verify native selection in reader comparisons ([ba27228](https://github.com/sebastian-software/ferriki/commit/ba27228efcc21babd830f0704c5a934af5b86c05))
* **deps:** require Ferroni 2.7.1 for prepared scanners ([adcf0b9](https://github.com/sebastian-software/ferriki/commit/adcf0b9aa540901cd00fe8788cdb3ddcfe49e679))
* **deps:** update Zstd and pin fuzz Ferroni ([755eab8](https://github.com/sebastian-software/ferriki/commit/755eab8826423db12b772d459bd1201184a7d79b))


### Performance Improvements

* **assets:** batch indexed program reads into reusable chunks ([22d57cd](https://github.com/sebastian-software/ferriki/commit/22d57cd4d7c3f5949ed6dea368359c923352799c))
* **assets:** cache decoded prepared packages between processes ([7fefb2c](https://github.com/sebastian-software/ferriki/commit/7fefb2c7a75e04b2e835a23ae51df2fc651f4766))
* **assets:** import prepared records with Ferroni 2.8 ([53c02bd](https://github.com/sebastian-software/ferriki/commit/53c02bdb87726ea916175169bef28aac98d3e768))
* **assets:** load prepared records directly with Ferroni 2.8 ([#338](https://github.com/sebastian-software/ferriki/issues/338)) ([3f26e16](https://github.com/sebastian-software/ferriki/commit/3f26e16ab6422ef2930440e22d05573a4bf57d3b))
* **assets:** read prepared scanner records on demand ([31c6460](https://github.com/sebastian-software/ferriki/commit/31c6460bd9896b3aa44d1ef9facf9ca472f3436a))
* **assets:** reuse decoded cache verification by file state ([486b825](https://github.com/sebastian-software/ferriki/commit/486b825b73151be7f83308c9e7dfce6acf96d4c0))
* **assets:** use Ferroni 2.7.2 shared archive storage ([34372b7](https://github.com/sebastian-software/ferriki/commit/34372b771e2eb8e5b1687313f3220031be529da7))

## [1.2.0](https://github.com/sebastian-software/ferriki/compare/v1.1.2...v1.2.0) (2026-10-24)


### Features

* **assets:** load prepared Eager sidecars by default ([#328](https://github.com/sebastian-software/ferriki/issues/328)) ([8f953a2](https://github.com/sebastian-software/ferriki/commit/8f953a2cf73a5bce88b752c5c6cba1452926d8dc)), closes [#325](https://github.com/sebastian-software/ferriki/issues/325)
* **homepage:** clarify value and show prepared output ([122383e](https://github.com/sebastian-software/ferriki/commit/122383e557d8b9abb28bcc1e8f514150d24beafe))
* **node:** identify asset downloads with a ferriki user agent ([27067f5](https://github.com/sebastian-software/ferriki/commit/27067f589303813544e523fb5c7e3c40991851c9))
* **textmate:** export and attach precompiled scanner archives ([0926a73](https://github.com/sebastian-software/ferriki/commit/0926a7397159cd856995974def3c15fb56210d7e))


### Bug Fixes

* bound YAML grammar variable expansion ([3e66ae5](https://github.com/sebastian-software/ferriki/commit/3e66ae5330ee6c12e3c003de9c8c0c0f0921ae90))
* **deps:** enforce patched TLS minimums for consumers ([74c70d4](https://github.com/sebastian-software/ferriki/commit/74c70d474db2f4835397e517fc64cc9339fa1733))
* **deps:** update ferroni to 2.5.2 with the precompiled feature ([e81bab1](https://github.com/sebastian-software/ferriki/commit/e81bab1fa5e7b25fd61f1681007bec77ba44ef16))
* **deps:** update patched TLS dependencies ([b1c8ae8](https://github.com/sebastian-software/ferriki/commit/b1c8ae8fd7efff8727de9989bb77567109714225))
* **docs:** align examples with lint and package checks ([6fd5e0c](https://github.com/sebastian-software/ferriki/commit/6fd5e0cd47b2eb725300ee0e640a964a17c55ef5))
* **docs:** satisfy drift regex lint ([419c656](https://github.com/sebastian-software/ferriki/commit/419c6563660fb3689e663674c44ab361f8e78535))
* **docs:** scope memory headline checks by scenario ([1b37ac0](https://github.com/sebastian-software/ferriki/commit/1b37ac018abba53e9b1e8e2e12989d4f2b0b5dff))
* **docs:** simplify release status matcher ([f8161fa](https://github.com/sebastian-software/ferriki/commit/f8161fab2e5c2adc4ba7e83b2135043f61e15181))
* **fuzz:** include sha2 in fuzz lockfile ([bf6c0d1](https://github.com/sebastian-software/ferriki/commit/bf6c0d149adeeefed65b79ed54768202a7e56333))
* **highlighter:** advance state on empty lines ([fa7b61d](https://github.com/sebastian-software/ferriki/commit/fa7b61d2c1aecf75bd25e1ab7f4f76dcf13c5ba6))
* **node:** bound standard-asset cache reads ([f5ece6a](https://github.com/sebastian-software/ferriki/commit/f5ece6a8fc8608416aba1416a531aee45d8578c5))
* **node:** honor embedded language prefetch precedence ([9f9775f](https://github.com/sebastian-software/ferriki/commit/9f9775f4dfa73dd4ea81e6f01f08560249021b09))
* **node:** prefetch custom registration dependencies ([c20d379](https://github.com/sebastian-software/ferriki/commit/c20d37992e55dd519859438bc05e53ffade3a5dc))
* **node:** support npm 12 pack metadata ([#299](https://github.com/sebastian-software/ferriki/issues/299)) ([063df81](https://github.com/sebastian-software/ferriki/commit/063df819ba06919143ea39ddfc921fdbcc23a263))
* **release:** verify prepared assets in public installs ([#330](https://github.com/sebastian-software/ferriki/issues/330)) ([d66ee44](https://github.com/sebastian-software/ferriki/commit/d66ee44145c8866c35f75ac275a2e7aea27c26e8)), closes [#325](https://github.com/sebastian-software/ferriki/issues/325)
* **remote:** bound cached asset reads by manifest size ([771cb3d](https://github.com/sebastian-software/ferriki/commit/771cb3d3e471265142660ce6a997efe9f79d3643))
* **remote:** close cache files before recovery ([69a321d](https://github.com/sebastian-software/ferriki/commit/69a321dd8b14539a7d6c8b4b648bcc49c34a5d80))
* **remote:** return an error for missing prefetch metadata ([f9659ac](https://github.com/sebastian-software/ferriki/commit/f9659ac528678e49eb9ed9f02d189add90dfbd59))
* **textmate:** report tokenizer budget overruns after scans ([5dae175](https://github.com/sebastian-software/ferriki/commit/5dae175f0cdf5861ffc9bdf56288f3d5cd242eb1))
* **workflows:** scope runner temp to steps ([b56f145](https://github.com/sebastian-software/ferriki/commit/b56f145edb11ac3919381d6ce5c0df83a4c61745))


### Performance Improvements

* avoid full-source replay for grammar-state continuation ([8fe1a02](https://github.com/sebastian-software/ferriki/commit/8fe1a025753156456f853c530a10783ad69d7e03))
* **textmate:** keep compiled grammars a registration doesn't affect ([39bdc9d](https://github.com/sebastian-software/ferriki/commit/39bdc9d1ed4f42291ace4815825ae71aa195e713))
* **textmate:** share static backreference patterns through the scanner cache ([2beec03](https://github.com/sebastian-software/ferriki/commit/2beec031750f3c0c00bbf9518546399ab82d6bcc))
* **textmate:** stop copying repositories and hashing sources during grammar builds ([3a4afa3](https://github.com/sebastian-software/ferriki/commit/3a4afa34d76044a0650890fbc9f61734ab7152c5))

## [1.1.2](https://github.com/sebastian-software/ferriki/compare/v1.1.1...v1.1.2) (2026-10-20)


### Bug Fixes

* **release:** materialize standard assets before packing for npm ([#284](https://github.com/sebastian-software/ferriki/issues/284)) ([8a959b2](https://github.com/sebastian-software/ferriki/commit/8a959b294357478b8233677b6bf0497a2249d3eb))


### Performance Improvements

* **deps:** adopt Ferroni 2.2.3 scanner optimization ([#283](https://github.com/sebastian-software/ferriki/issues/283)) ([5e1b00e](https://github.com/sebastian-software/ferriki/commit/5e1b00e1a9f6308ac4cd22541a28c502a72019ec))
* **node:** render inline multi-theme HTML natively ([#281](https://github.com/sebastian-software/ferriki/issues/281)) ([e7a4fb1](https://github.com/sebastian-software/ferriki/commit/e7a4fb17e1eb34b45d4ed1bcb8d36d8de4ce85d8))
* reduce highlighting and inline HTML allocations ([#279](https://github.com/sebastian-software/ferriki/issues/279)) ([ab3b911](https://github.com/sebastian-software/ferriki/commit/ab3b911f2659f8d95c516dbfd71c0d72ac6f5abe))

## [1.1.1](https://github.com/sebastian-software/ferriki/compare/v1.1.0...v1.1.1) (2026-10-16)


### Bug Fixes

* **ci:** update rustls and retry transient asset downloads ([cd0632b](https://github.com/sebastian-software/ferriki/commit/cd0632b37ed2b7eee178c84a7f04d86d07aafbbc))
* **deps:** update ferroni to 2.2.2 ([775f1f4](https://github.com/sebastian-software/ferriki/commit/775f1f42c3edffd8b3471112d7a07cd0d3d21b29))
* **deps:** update napi native binding patches ([#273](https://github.com/sebastian-software/ferriki/issues/273)) ([5b5a43d](https://github.com/sebastian-software/ferriki/commit/5b5a43d71270ac9f3a350c6ef4ce75da7c430bc3))
* **homepage:** use a mirror for the legacy Ferromark catalog ([d967a1d](https://github.com/sebastian-software/ferriki/commit/d967a1d6006b44543f963813f3d455b4b42d324f))
* **textmate:** preserve upstream empty rule semantics ([#274](https://github.com/sebastian-software/ferriki/issues/274)) ([30b3622](https://github.com/sebastian-software/ferriki/commit/30b36228ee4718187f18027726b36c1498b975ac))

## [1.1.0](https://github.com/sebastian-software/ferriki/compare/v1.0.0...v1.1.0) (2026-10-13)


### Features

* **grammars:** own curated sources and immutable asset delivery ([09782d0](https://github.com/sebastian-software/ferriki/commit/09782d016d066d1ae96b6856eb23b3ab72520ea3))
* **react:** isolate code macros with automatic Shadow DOM SSR ([9cf2c61](https://github.com/sebastian-software/ferriki/commit/9cf2c619386da699509516be0ec140a7dc575821))
* **render:** highlight declarative decorations in one native operation ([#257](https://github.com/sebastian-software/ferriki/issues/257)) ([d352552](https://github.com/sebastian-software/ferriki/commit/d352552db2d9f96f135cf1b07234e01d5b6b3d2f))


### Bug Fixes

* **release:** retain public npm install diagnostics ([5658a58](https://github.com/sebastian-software/ferriki/commit/5658a583d8c5cbef329da0b9ad8de88b936c3da4))
* **release:** stream bounded npm install diagnostics ([ddd0f69](https://github.com/sebastian-software/ferriki/commit/ddd0f6955cf71bbffdeeae337a0956d89dc530c1))


### Performance Improvements

* reduce allocations during warm highlighting ([#265](https://github.com/sebastian-software/ferriki/issues/265)) ([f68bb01](https://github.com/sebastian-software/ferriki/commit/f68bb01f013613157846ea492281166d6595b922))
* **textmate:** share cached theme rules ([e0374c0](https://github.com/sebastian-software/ferriki/commit/e0374c0623ace44c2f5286311755b08df77a2b8d))

## [1.0.0](https://github.com/sebastian-software/ferriki/compare/v0.14.0...v1.0.0) (2026-10-10)


### Miscellaneous Chores

* record 1.0 release acceptance ([#258](https://github.com/sebastian-software/ferriki/issues/258)) ([3459022](https://github.com/sebastian-software/ferriki/commit/34590220120cb56a1a473208fc0e1505ba5439ea))

## [0.14.0](https://github.com/sebastian-software/ferriki/compare/v0.13.0...v0.14.0) (2026-10-10)


### Features

* **render:** move decoration policy into Rust ([#250](https://github.com/sebastian-software/ferriki/issues/250)) ([819deba](https://github.com/sebastian-software/ferriki/commit/819debad8b7d4e141e9c1b233257f40c62102eb4))


### Bug Fixes

* gate registry publishing on exact release CI ([#255](https://github.com/sebastian-software/ferriki/issues/255)) ([e9aa0b9](https://github.com/sebastian-software/ferriki/commit/e9aa0b92bd86ab19f239b52697f8c2d2153c941c))
* **node:** load CSS shorthand assets and recover singleton initialization ([#253](https://github.com/sebastian-software/ferriki/issues/253)) ([814b304](https://github.com/sebastian-software/ferriki/commit/814b3044d2e0f66cf81be66da84807dd2dcd1a75))
* **release:** recover partial npm publication and verify crates ([#256](https://github.com/sebastian-software/ferriki/issues/256)) ([7cfb66d](https://github.com/sebastian-software/ferriki/commit/7cfb66d504b12fa42111346c28fb94a2a0ec4573))
* **types:** document stage-aware transformer callbacks ([#252](https://github.com/sebastian-software/ferriki/issues/252)) ([8f7b4f9](https://github.com/sebastian-software/ferriki/commit/8f7b4f9596e6b29bae3e35841a6c613733f6b9e0))


### Performance Improvements

* **render:** memoize scope classes and style hashes per render ([0715304](https://github.com/sebastian-software/ferriki/commit/07153043a3fb931d343eb7e179abc7c9188f562c))
* **textmate:** share scanner patterns across registry grammars ([#235](https://github.com/sebastian-software/ferriki/issues/235)) ([dc84a14](https://github.com/sebastian-software/ferriki/commit/dc84a14ae618b0606e4916a4cf58f83cc881a6fe))

## [0.13.0](https://github.com/sebastian-software/ferriki/compare/v0.12.0...v0.13.0) (2026-10-10)


### Features

* upgrade Ferroni to 2.1 and expose prefilter control ([#231](https://github.com/sebastian-software/ferriki/issues/231)) ([36a2f73](https://github.com/sebastian-software/ferriki/commit/36a2f735e58c28426cc1a9cbb93fe751153c1947))


### Bug Fixes

* **ci:** read the published sidecar without an external tar ([75bef63](https://github.com/sebastian-software/ferriki/commit/75bef63cb5186396ec1103ed9a2f8af2790fcea4))
* stop Blacksmith measurements after a process timeout ([#233](https://github.com/sebastian-software/ferriki/issues/233)) ([2914f90](https://github.com/sebastian-software/ferriki/commit/2914f90375979d4ec6e05f4b92e07ac2514619b2))


### Performance Improvements

* **core:** convert typed token results with cached keys and shared strings ([fa293c5](https://github.com/sebastian-software/ferriki/commit/fa293c5ebf4c9b6ffead0b216a5917c7a8f0f569))
* **textmate:** keep compiled grammars when the theme changes ([3996b85](https://github.com/sebastian-software/ferriki/commit/3996b85e146bf29678afd799571f1187e63acbc7))

## [0.12.0](https://github.com/sebastian-software/ferriki/compare/v0.11.0...v0.12.0) (2026-10-04)


### ⚠ BREAKING CHANGES

* The build-only `@ferriki/core/macro-transform` entry (`findInlineCodeMacros`) is removed without a compatibility alias. `@ferriki/vite` requires Vite 8 (peer `vite: ^8.0.0`) and depends only on `@ferriki/core` and `magic-string`. The `data-highlight="auto"` HTML entry path and the static intrinsic JSX path are removed; `code()` and `<Code />` are the adapter's entry points. The imported macro name (`code`, `Code` or an alias) is reserved in its module, so any declaration with that name is a compile error; a module that imports `code()` cannot destructure `({ code })` and renames the binding or imports `code as prepareCode`. A macro specifier spelled with escape sequences is no longer recognized at build time.

### Features

* move inline macro recognition from the native addon to the Vite adapter ([#218](https://github.com/sebastian-software/ferriki/issues/218)) ([38747b6](https://github.com/sebastian-software/ferriki/commit/38747b6634c09e2bb28aa1063098826ecce106ca))

## [0.11.0](https://github.com/sebastian-software/ferriki/compare/v0.10.0...v0.11.0) (2026-10-04)


### Features

* add static-source React Code macro ([#214](https://github.com/sebastian-software/ferriki/issues/214)) ([eecbda2](https://github.com/sebastian-software/ferriki/commit/eecbda28dd7f1bd7a960fcc173f4fa6e6cd59611))
* prepare inline highlighting macros at build time ([#212](https://github.com/sebastian-software/ferriki/issues/212)) ([a6f09a4](https://github.com/sebastian-software/ferriki/commit/a6f09a47b37a8bdcbba2a8baa19bb192dab9eff6))
* support React macro render functions and className ([#215](https://github.com/sebastian-software/ferriki/issues/215)) ([778f2ee](https://github.com/sebastian-software/ferriki/commit/778f2eefdd79e254cfdefb9f2dbd7b7ac418d3cd))


### Bug Fixes

* **ci:** keep fuzz releases pinned and publish Vite tarballs ([#209](https://github.com/sebastian-software/ferriki/issues/209)) ([e0e05c8](https://github.com/sebastian-software/ferriki/commit/e0e05c8f378e5afffa95159a6125c11044aae163))

## [0.10.0](https://github.com/sebastian-software/ferriki/compare/v0.9.0...v0.10.0) (2026-10-03)


### ⚠ BREAKING CHANGES

* remove public Node token and HAST outputs ([#208](https://github.com/sebastian-software/ferriki/issues/208))

### Features

* **bench:** include Phiki in the highlighting comparison ([#205](https://github.com/sebastian-software/ferriki/issues/205)) ([d06967e](https://github.com/sebastian-software/ferriki/commit/d06967e319b01b380675f09d8c66d9b85e963058))
* expose advisory grammar backtracking diagnostics ([#202](https://github.com/sebastian-software/ferriki/issues/202)) ([5608d0c](https://github.com/sebastian-software/ferriki/commit/5608d0cd12d2840116c92148fb2981eff2b586e3))
* remove public Node token and HAST outputs ([#208](https://github.com/sebastian-software/ferriki/issues/208)) ([6658dea](https://github.com/sebastian-software/ferriki/commit/6658dea1c63291ffaa82eff4ff1de17a80ef2e7e))
* **vite:** support code authoring transformers ([#204](https://github.com/sebastian-software/ferriki/issues/204)) ([8d315fc](https://github.com/sebastian-software/ferriki/commit/8d315fc64ea658a1b2a403962c61f63b0fa4f24f))

## [0.9.0](https://github.com/sebastian-software/ferriki/compare/v0.8.3...v0.9.0) (2026-10-03)


### Features

* fetch Node assets with built-in fetch ([89cf88b](https://github.com/sebastian-software/ferriki/commit/89cf88bffe7c2d8696bee375292714f674d1b1b9))
* **homepage:** migrate to Ferramenta Family 2 ([#200](https://github.com/sebastian-software/ferriki/issues/200)) ([a2d59e3](https://github.com/sebastian-software/ferriki/commit/a2d59e3613157dd2b06b893118c1c10cf5095bcf))
* support reusable transformer defaults and Rust multi-theme tokens ([#185](https://github.com/sebastian-software/ferriki/issues/185)) ([8e9dcfa](https://github.com/sebastian-software/ferriki/commit/8e9dcfa36a2bdb4b3499a66b706a0edde8d79e3b))
* **vite:** add optional build-time highlighting adapter ([050c128](https://github.com/sebastian-software/ferriki/commit/050c128987b43f046c7c48c525445bfd870a2897))
* **vite:** highlight marked HTML and JSX at build time ([daa27c5](https://github.com/sebastian-software/ferriki/commit/daa27c59edbde693fe769d8c28a6d7bef61dd9f8))
* **vite:** highlight marked HTML and JSX at build time ([#197](https://github.com/sebastian-software/ferriki/issues/197)) ([daa27c5](https://github.com/sebastian-software/ferriki/commit/daa27c59edbde693fe769d8c28a6d7bef61dd9f8))


### Bug Fixes

* **api:** check and correct Shiki type compatibility ([#191](https://github.com/sebastian-software/ferriki/issues/191)) ([a0da6f8](https://github.com/sebastian-software/ferriki/commit/a0da6f8bd2355e45db2c58bfe2be0f2c80f181a2))
* **node:** preserve single-theme HAST styles ([b939526](https://github.com/sebastian-software/ferriki/commit/b9395269f3130c46820cd76806d51458f9bcf41d))
* **node:** preserve single-theme HAST styles ([7229109](https://github.com/sebastian-software/ferriki/commit/72291092e4183b67f541d18480c881a9c781b102))
* **node:** preserve single-theme HAST styles ([#195](https://github.com/sebastian-software/ferriki/issues/195)) ([b939526](https://github.com/sebastian-software/ferriki/commit/b9395269f3130c46820cd76806d51458f9bcf41d))


### Performance Improvements

* **node:** download standard assets with fetch ([1467e18](https://github.com/sebastian-software/ferriki/commit/1467e1872892e5faf3dc7d98aebf243a6e498152))
* **node:** download standard assets with fetch ([#196](https://github.com/sebastian-software/ferriki/issues/196)) ([1467e18](https://github.com/sebastian-software/ferriki/commit/1467e1872892e5faf3dc7d98aebf243a6e498152))

## [0.8.3](https://github.com/sebastian-software/ferriki/compare/v0.8.2...v0.8.3) (2026-10-01)


### Bug Fixes

* **release:** verify the CDN after publishing and give npm twenty minutes ([#179](https://github.com/sebastian-software/ferriki/issues/179)) ([ad651b4](https://github.com/sebastian-software/ferriki/commit/ad651b411b46c1b497fa5085bc0bce6c5a690b39))

## [0.8.2](https://github.com/sebastian-software/ferriki/compare/v0.8.1...v0.8.2) (2026-10-01)


### Bug Fixes

* **bench:** complete profiling receipts and benchmark gates ([#169](https://github.com/sebastian-software/ferriki/issues/169)) ([5ba30d7](https://github.com/sebastian-software/ferriki/commit/5ba30d7327d97001f5278646201bd20deeff7aaf))


### Performance Improvements

* **render:** avoid copying HTML strings without escape characters ([#178](https://github.com/sebastian-software/ferriki/issues/178)) ([002ae02](https://github.com/sebastian-software/ferriki/commit/002ae0270925ba6e487fb66d9dc69b2c285af4c0))

## [0.8.1](https://github.com/sebastian-software/ferriki/compare/v0.8.0...v0.8.1) (2026-10-01)


### Performance Improvements

* **render:** write inline HTML directly without building HAST ([#175](https://github.com/sebastian-software/ferriki/issues/175)) ([1c75617](https://github.com/sebastian-software/ferriki/commit/1c75617b86cb6f50dd8b67007ccdaa646b8887c9))

## [0.8.0](https://github.com/sebastian-software/ferriki/compare/v0.7.0...v0.8.0) (2026-09-30)


### ⚠ BREAKING CHANGES

* @ferriki/core no longer bundles grammar and theme payloads. The first load of a language or theme downloads it, so offline environments need a populated cache or a mirror (FERRIKI_ASSETS_BASE_URL). Synchronous factories and highlighting no longer load standard languages or themes that were never loaded asynchronously and are not cached; they throw ERR_ASSET.

### Features

* add optional nested scope class highlighting ([661ee1e](https://github.com/sebastian-software/ferriki/commit/661ee1e104c7888e4d07f00d13b24a72823ef96a))
* load Node standard assets from the CDN instead of bundling them ([#170](https://github.com/sebastian-software/ferriki/issues/170)) ([a8eecc1](https://github.com/sebastian-software/ferriki/commit/a8eecc1485a1024e00a54fa2b5ba1285b8016318))


### Bug Fixes

* use fixed-size token chunks for current Clippy ([6c25aa8](https://github.com/sebastian-software/ferriki/commit/6c25aa8bfd07a2740285fd7d40f5a6e73935fac7))


### Performance Improvements

* avoid duplicate grammar scans for scoped tokens ([#174](https://github.com/sebastian-software/ferriki/issues/174)) ([f0afd51](https://github.com/sebastian-software/ferriki/commit/f0afd51935a20e8b233ec46e2fb23a575c9b0680))

## [0.7.0](https://github.com/sebastian-software/ferriki/compare/v0.6.0...v0.7.0) (2026-09-30)


### Features

* **assets:** pin every standard payload in a release manifest ([6c6bea3](https://github.com/sebastian-software/ferriki/commit/6c6bea36e51770cb0083ea4d8871bd65a466125d)), closes [#141](https://github.com/sebastian-software/ferriki/issues/141)
* **bench:** add TIOBE workloads for Ferroni comparisons ([30ba288](https://github.com/sebastian-software/ferriki/commit/30ba2883570e160414c61fde60e2d63d4fc62559))
* load standard assets from the CDN with the remote feature ([7635557](https://github.com/sebastian-software/ferriki/commit/7635557289fae3d860fbe419d94466c6df14e005)), closes [#141](https://github.com/sebastian-software/ferriki/issues/141)


### Bug Fixes

* **bench:** flush large worker reports before exiting ([fe52cbc](https://github.com/sebastian-software/ferriki/commit/fe52cbceda2d359d3c35eaea709730e091d8e317))
* **build:** resolve benchmark metadata with locked dependencies ([4671bb1](https://github.com/sebastian-software/ferriki/commit/4671bb1e3d545f39c360e7abed90f6b8a01a3354))


### Performance Improvements

* **bench:** record two complete TIOBE baseline runs ([3b20bc7](https://github.com/sebastian-software/ferriki/commit/3b20bc77831ea96ec098fdd53b3c858d23928dd5))

## [0.6.0](https://github.com/sebastian-software/ferriki/compare/v0.5.0...v0.6.0) (2026-09-29)


### ⚠ BREAKING CHANGES

* HighlightToken::font_style is Option<FontStyle> instead of Option<i32>, and token_type is Option<StandardTokenType> instead of Option<u8>.
* **assets:** the binary asset format is version 3. Assets generated for format 2 must be regenerated. ferriki-asset-gen no longer exports its generate and import modules, and its schema types can no longer be built with struct literals outside the crate; use AssetSourceRef::new.
* **textmate:** ferriki-textmate modules are private; import from the crate root. Types such as Rule, RuleId, RawRule, Matcher, ScopeStack, Theme and the re-exported ferroni scanner types are no longer public. Raw theme input and GrammarConfiguration must be built with Default and the with_* setters.

### Features

* **assets:** encode catalogs with postcard and narrow the codec crate API ([23a7727](https://github.com/sebastian-software/ferriki/commit/23a7727ebd18556161c38fc9c6456cbf480f9afa))
* **textmate:** keep the port's modules private behind a curated API ([1cea59a](https://github.com/sebastian-software/ferriki/commit/1cea59abd0d6b38b6283c934b85dd1a252e36c22))
* type token font styles and token types, derive common traits ([538619d](https://github.com/sebastian-software/ferriki/commit/538619dcbe5607b20d7de8e8fae75dc233a17c05))

## [0.5.0](https://github.com/sebastian-software/ferriki/compare/v0.4.1...v0.5.0) (2026-09-29)


### ⚠ BREAKING CHANGES

* add verified asset sources and extensible Rust options

### Features

* add verified asset sources and extensible Rust options ([2131d38](https://github.com/sebastian-software/ferriki/commit/2131d38fbba91f93da6e729e7552729e21a2de7a))


### Bug Fixes

* match Shiki multi-theme rendering ([61f19c6](https://github.com/sebastian-software/ferriki/commit/61f19c62215428ca9bbec01f32213437f1fdd9db))
* **npm:** stop shipping a Linux addon in the main package ([a813367](https://github.com/sebastian-software/ferriki/commit/a81336772043c1b794c3bd27a907f9cce777bc27))


### Performance Improvements

* **deps:** update ferroni to 1.6.1 ([6a36499](https://github.com/sebastian-software/ferriki/commit/6a36499ad4c22e82494a857416027d196ff5f426))

## [0.4.1](https://github.com/sebastian-software/ferriki/compare/v0.4.0...v0.4.1) (2026-09-28)


### Bug Fixes

* **release:** wait for npm to serve new versions and normalize sidecar repository ([d7a419d](https://github.com/sebastian-software/ferriki/commit/d7a419d68cd92dc25fddac469b14e3c74a93f4f5))

## [0.4.0](https://github.com/sebastian-software/ferriki/compare/v0.3.0...v0.4.0) (2026-09-27)


### ⚠ BREAKING CHANGES

* macOS Intel (`darwin-x64`) is no longer a supported native target and no `@ferriki/darwin-x64` sidecar is published.
* the `@ferriki/core/native` subpath is no longer exported; use `ferrikiVersion()` from `@ferriki/core` to check that the native binding loaded.
* install and import `@ferriki/core` instead of `ferriki` (and `@ferriki/core/native` instead of `ferriki/native`); the platform sidecars are published as `@ferriki/<platform>`. No version of these packages has been published before.
* the optional native sidecars are now published as `ferriki-<platform>` rather than `@sebastian-software/ferriki-<platform>`.

### Features

* drop the macOS Intel native target ([00aa74c](https://github.com/sebastian-software/ferriki/commit/00aa74ce0774a96f650ab3ffa9384188c51612a4)), closes [#52](https://github.com/sebastian-software/ferriki/issues/52)
* keep the native binding loader internal ([ab1bfff](https://github.com/sebastian-software/ferriki/commit/ab1bfff11aad92fcfbbad3ad28793d5868e81ecc)), closes [#136](https://github.com/sebastian-software/ferriki/issues/136)
* **native:** add Linux musl and Windows arm64 targets ([dede78e](https://github.com/sebastian-software/ferriki/commit/dede78e86d81b2f47386aae53962f8fd0a2daca9))
* publish under the [@ferriki](https://github.com/ferriki) npm scope ([f975ae0](https://github.com/sebastian-software/ferriki/commit/f975ae031920864943747b4859dcb9059c6d81c3))
* rename the native sidecars to unscoped ferriki-&lt;platform&gt; ([#106](https://github.com/sebastian-software/ferriki/issues/106)) ([71d47a3](https://github.com/sebastian-software/ferriki/commit/71d47a379ac9054380343eaeb39f6ae2a4322566))
* **rust:** expose reusable highlighter for Ferromark ([#128](https://github.com/sebastian-software/ferriki/issues/128)) ([6bff499](https://github.com/sebastian-software/ferriki/commit/6bff499ea63943adebee15f547a1e90c29933fa9))


### Bug Fixes

* **ci:** publish platform packages from local paths ([#91](https://github.com/sebastian-software/ferriki/issues/91)) ([f21104f](https://github.com/sebastian-software/ferriki/commit/f21104f7a33984c3ddc6c997067ba9d22f668623))
* harden release workflow contract ([8bb734a](https://github.com/sebastian-software/ferriki/commit/8bb734a14f276c7037e73b3954b5d4feb7e87f32))
* **release:** let release-please update platform versions ([#92](https://github.com/sebastian-software/ferriki/issues/92)) ([c0e4593](https://github.com/sebastian-software/ferriki/commit/c0e4593b6295efb4cf83c3b091477861790b77cd))


### Performance Improvements

* **textmate:** scan with CAPTURE_GROUP and drop the direct-search fallback ([d38deb6](https://github.com/sebastian-software/ferriki/commit/d38deb69972f935e5c71b2b25c996bc2ebadb403))

## [0.3.0](https://github.com/sebastian-software/ferriki/compare/v0.2.1...v0.3.0) (2026-09-06)


### Features

* add Ardo-grade multi-theme highlighting ([3451d87](https://github.com/sebastian-software/ferriki/commit/3451d87eee77497070d7e53466f55600c324ee56))
* add native platform sidecar packages ([#85](https://github.com/sebastian-software/ferriki/issues/85)) ([3fa5a00](https://github.com/sebastian-software/ferriki/commit/3fa5a003b27050b4f3c8f1c33374a2e5e42a9e3e))
* add token explanations and grammar state ([63dc738](https://github.com/sebastian-software/ferriki/commit/63dc738a9ec424eeea092a9755f67dc920726bb5))
* add token explanations and grammar state ([b03714b](https://github.com/sebastian-software/ferriki/commit/b03714be0b02f01c89aafc9286503bf2ec7676b4)), closes [#47](https://github.com/sebastian-software/ferriki/issues/47)
* **core:** add native codeToHast path ([5ed3144](https://github.com/sebastian-software/ferriki/commit/5ed31443d3476c542051a48cd36c3b9ea4ce6811))
* **core:** make render options native ([b9961b8](https://github.com/sebastian-software/ferriki/commit/b9961b8bf65939653c2e910ad10dead42c03bce7))
* define supported native platform matrix ([da11626](https://github.com/sebastian-software/ferriki/commit/da116260f2d2837b27c150fee55cbc4e9f1e3094))
* define supported native platform matrix ([dfbe7a7](https://github.com/sebastian-software/ferriki/commit/dfbe7a7185ae78394a8b0e98d8c1f639df5bd9e0))
* expose enumerable bundled catalogs ([5b3658f](https://github.com/sebastian-software/ferriki/commit/5b3658fe8b8a489a43393a64a934bab036196053))
* implement the JS transformer and decoration pipeline ([5d8013a](https://github.com/sebastian-software/ferriki/commit/5d8013aa240cf5feea0de9404fcfad7872bcaedf))
* make ANSI input contract explicit ([5f5a7b5](https://github.com/sebastian-software/ferriki/commit/5f5a7b560f719e896e0fd53486814093e316c1f8)), closes [#48](https://github.com/sebastian-software/ferriki/issues/48)
* **node:** default to the native backend and expose Shiki subpaths ([453a550](https://github.com/sebastian-software/ferriki/commit/453a550640f57f71fee3e85537df507e5383c45b))
* **node:** default to the native backend and expose Shiki subpaths ([e237380](https://github.com/sebastian-software/ferriki/commit/e237380cc8fbbf4398b19a9ef71f8d779a4991b1))
* **node:** publish ferriki via release-please with platform binaries ([30edf1c](https://github.com/sebastian-software/ferriki/commit/30edf1c449709d1d94004e87b734e7291684b137))
* **node:** restore native shiki facade ([6485a78](https://github.com/sebastian-software/ferriki/commit/6485a78a6f059e993598632d46905867e5ac7a13))
* **node:** type native highlighter api ([8381ded](https://github.com/sebastian-software/ferriki/commit/8381dedd6a5489c62c698baf5f77d291821e2971))
* **node:** wire standard asset loading into native adapter ([6793d72](https://github.com/sebastian-software/ferriki/commit/6793d72d7342f9e28fed8379d4228b0f1a96126e))
* stabilize public Ferriki error contracts ([#70](https://github.com/sebastian-software/ferriki/issues/70)) ([a35f8f2](https://github.com/sebastian-software/ferriki/commit/a35f8f2aeb087535f2ea9cb1cc5ddeb483165072))
* support validated custom registrations ([ebd0cbc](https://github.com/sebastian-software/ferriki/commit/ebd0cbc49b0d09b222a380fac27b8ab475ea5e66)), closes [#46](https://github.com/sebastian-software/ferriki/issues/46)


### Bug Fixes

* **api:** expose bundled language and theme key types ([#90](https://github.com/sebastian-software/ferriki/issues/90)) ([00ae483](https://github.com/sebastian-software/ferriki/commit/00ae48368c3411898ef5909e8bbc39c52b0a2af2))
* **ci:** point pnpm setup at node workspace and repair lint/typecheck ([561e8c9](https://github.com/sebastian-software/ferriki/commit/561e8c92ab764b04e5348e72796d6fdeb1275cdc))
* **compat:** restore vue injection parity ([167b26d](https://github.com/sebastian-software/ferriki/commit/167b26dda2e129c94380ff68c42b1c278b5e7d9c))
* **core:** normalize standard assets and restore native shiki parity ([9514886](https://github.com/sebastian-software/ferriki/commit/95148866b0ec88a09746cb855d9985c472255332))
* **core:** remove astro renderer fallback ([7e70caf](https://github.com/sebastian-software/ferriki/commit/7e70cafc1f61f4f5be589d3b1dab08cc63df6edd))
* **core:** remove vue renderer fallback ([b9f6c1d](https://github.com/sebastian-software/ferriki/commit/b9f6c1d17f8c358a1af02cc823cdb2b6b3ad142e))
* **node:** exclude legacy addon from tarball via explicit globs ([bada0d5](https://github.com/sebastian-software/ferriki/commit/bada0d532ac1ed110717dd4a126c76fb93271d4b))
* **node:** preserve core function signatures ([c29bbf1](https://github.com/sebastian-software/ferriki/commit/c29bbf127b439b0b2f7eb692eb4ff03429fbd0ff))
* **node:** replace transitional shiki-rust naming and re-guard the workspace root ([f9802ae](https://github.com/sebastian-software/ferriki/commit/f9802aef272cd2c90775ec63d63f0c12e828a35f))
* **node:** replace transitional shiki-rust naming with ferriki ([4b75c7c](https://github.com/sebastian-software/ferriki/commit/4b75c7c2ff489f1d398edcf416cf1c6557969268))
* **node:** ship standard assets ([bfb2f08](https://github.com/sebastian-software/ferriki/commit/bfb2f08b5de0a8af32cbb58c0411eb5332c1e837))
* reject unsupported public api options ([1025b18](https://github.com/sebastian-software/ferriki/commit/1025b188fe81908c2d9983b68eaaeb0c4f9a8cde))
* reject unsupported public API options ([3ed3dfb](https://github.com/sebastian-software/ferriki/commit/3ed3dfb59fa277b492c56163aff0bed539b523b0))
* require Node 20, matching upstream shiki@4 and @shikijs/types ([e56d084](https://github.com/sebastian-software/ferriki/commit/e56d0844392cd7ec7c444b1fc6296af01a2fcded))
* resolve windows native target ([47fcf38](https://github.com/sebastian-software/ferriki/commit/47fcf38471a599f3eed0405e955de4fdb9d9d218))
* sort the npm files array for jsonc lint ([7bf465a](https://github.com/sebastian-software/ferriki/commit/7bf465a6a5d0ad5bf13831b75e1f9e6eece4243f))

## [0.2.1](https://github.com/sebastian-software/ferriki/compare/v0.2.0...v0.2.1) (2026-09-06)

### Features

* **node:** prepare the native sidecar release candidate and public install verification

## [0.2.0](https://github.com/sebastian-software/ferriki/compare/v0.1.0...v0.2.0) (2026-07-10)


### Features

* **core:** add native codeToHast path ([5ed3144](https://github.com/sebastian-software/ferriki/commit/5ed31443d3476c542051a48cd36c3b9ea4ce6811))
* **core:** make render options native ([b9961b8](https://github.com/sebastian-software/ferriki/commit/b9961b8bf65939653c2e910ad10dead42c03bce7))
* **node:** publish ferriki via release-please with platform binaries ([30edf1c](https://github.com/sebastian-software/ferriki/commit/30edf1c449709d1d94004e87b734e7291684b137))
* **node:** wire standard asset loading into native adapter ([6793d72](https://github.com/sebastian-software/ferriki/commit/6793d72d7342f9e28fed8379d4228b0f1a96126e))


### Bug Fixes

* **ci:** point pnpm setup at node workspace and repair lint/typecheck ([561e8c9](https://github.com/sebastian-software/ferriki/commit/561e8c92ab764b04e5348e72796d6fdeb1275cdc))
* **compat:** restore vue injection parity ([167b26d](https://github.com/sebastian-software/ferriki/commit/167b26dda2e129c94380ff68c42b1c278b5e7d9c))
* **core:** normalize standard assets and restore native shiki parity ([9514886](https://github.com/sebastian-software/ferriki/commit/95148866b0ec88a09746cb855d9985c472255332))
* **core:** remove astro renderer fallback ([7e70caf](https://github.com/sebastian-software/ferriki/commit/7e70cafc1f61f4f5be589d3b1dab08cc63df6edd))
* **core:** remove vue renderer fallback ([b9f6c1d](https://github.com/sebastian-software/ferriki/commit/b9f6c1d17f8c358a1af02cc823cdb2b6b3ad142e))
* **node:** exclude legacy addon from tarball via explicit globs ([bada0d5](https://github.com/sebastian-software/ferriki/commit/bada0d532ac1ed110717dd4a126c76fb93271d4b))
