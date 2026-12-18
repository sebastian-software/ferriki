import type { ArdoMetaFunction } from "ardo/runtime";

import {
  MonoActions,
  MonoInterlude,
  MonoProductPage,
  type MonoProductPageProps,
} from "ferramenta-family/monografie";
import { banner, motion, opening } from "ferramenta-family/photography/ferriki";
import { displayName, family, WORKSHOP } from "ferramenta-family/registry";

import { Code, Compatibility, Coverage, Family, Themes } from "../components/feature-sections";
import { agreement, corpus, shikiRange } from "../components/homepage-data";
import { BuildTime, Explainer, Prepared, Speed } from "../components/story-sections";
import { grammarCount } from "../data/grammar-catalog";
import { nodeVersion, releaseLine, rustVersion, themeCount } from "../version";

// oxlint-disable-next-line react/only-export-components -- Ardo reads route metadata.
export const meta: ArdoMetaFunction = () => [
  { title: "Ferriki — Syntax highlighting with your editor’s grammars" },
  {
    name: "description",
    content:
      "Ferriki highlights code with the TextMate grammars and themes your editor uses: a native Rust engine with Shiki-style calls for Node.js, a Rust crate and a Vite adapter that highlights at build time.",
  },
];
// oxlint-disable-next-line react/only-export-components -- Ardo reads the route layout.
export const handle = { layout: "bare" };

const member = family.find((entry) => entry.name === "ferriki");
if (member === undefined) throw new Error("Ferriki is missing from the family registry.");
const tool = member;

const installation = {
  label: "Installation",
  bridge: "You have seen what Ferriki prints. Now set it up for your own code.",
  title: "Highlight your first block.",
  align: "end",
  lead: (
    <>
      <p id="start">
        Choose where to run Ferriki. Use Node.js in a publishing script or a CMS worker, Rust inside
        your application, or Vite when you build a site.
      </p>
      <p>
        Grammars and themes are not bundled. The first call downloads the ones it needs from a
        release-pinned CDN, checks their SHA-256 digests and caches them on disk. For offline
        builds, fill the cache ahead of time or point Ferriki at a mirror.
      </p>
    </>
  ),
  commands: [
    {
      value: "node",
      label: "Node.js",
      command: "npm install @ferriki/core",
      note: `Requires Node.js ${nodeVersion} or newer.`,
    },
    {
      value: "rust",
      label: "Rust",
      command: "cargo add ferriki --features remote",
      note: `Requires Rust ${rustVersion} or newer. The remote feature fetches standard language packages.`,
    },
    {
      value: "vite",
      label: "Vite",
      command: "npm install -D @ferriki/core @ferriki/vite",
      note: "Use the adapter with Vite 8.",
    },
  ],
} satisfies MonoProductPageProps["install"];

export default function HomePage() {
  return (
    <MonoProductPage
      hero={{
        product: "ferriki",
        photo: opening,
        banner,
        instrumentLabel: opening.alt,
        kicker: `${tool.what} · ${releaseLine} · Rust, Node.js and Vite`,
        title: displayName(tool),
        subtitle: "Your editor’s colors, on your page.",
        pitch: (
          <>
            Give readers the familiar cues of your VS Code theme. Ferriki runs TextMate grammars at
            build time and sends the browser finished HTML. Across {corpus.files} files in{" "}
            {corpus.languages} languages, it took less time overall than either Shiki engine.{" "}
            <a href="#evidence">Compare the timings&nbsp;↓</a>
          </>
        ),
        figures: [
          {
            value: shikiRange,
            label: `as long as Ferriki took Shiki’s WebAssembly engine for the same ${corpus.files} files, on Linux and macOS`,
            href: "#evidence",
          },
          {
            value: `${agreement.same} / ${agreement.of}`,
            label: "repository files with HTML identical to Shiki’s, byte for byte",
            href: "#compatibility",
          },
          {
            value: grammarCount,
            label: `grammars and ${themeCount} themes in the standard packages`,
            href: "#coverage",
          },
        ],
      }}
      close={{
        line: "Your editor’s colors, printed before the reader arrives.",
        text: "One call in Node.js or Rust highlights the block. The guides cover class-based themes, the Vite adapter, migrating from Shiki and the language catalog.",
      }}
      guide="/guide/getting-started"
      install={installation}
      links={
        <MonoActions>
          <a href="/guide/getting-started">Start with Node.js</a>
          <a href="/rust/getting-started">Start with Rust</a>
          <a href="/guide/build-time-macros">Set up Vite</a>
          <a href="https://www.npmjs.com/package/@ferriki/core">npm ↗</a>
          <a href="https://crates.io/crates/ferriki">crates.io ↗</a>
          <a href={tool.repo}>GitHub ↗</a>
          <a id="work" href={WORKSHOP.consulting}>
            Integration and support ↗
          </a>
        </MonoActions>
      }
    >
      <Explainer />
      <MonoInterlude {...motion} />
      <Speed />
      <Prepared />
      <BuildTime />
      <Themes />
      <Code />
      <Compatibility />
      <Coverage />
      <Family />
    </MonoProductPage>
  );
}
