import type { ArdoMetaFunction } from "ardo/runtime";

import {
  MonoActions,
  MonoHeroInstall,
  MonoInterlude,
  MonoProductPage,
  type MonoProductPageProps,
} from "ferramenta-family/monografie";
import { banner, motion, opening } from "ferramenta-family/photography/ferriki";
import { displayName, family } from "ferramenta-family/registry";

import { Compatibility, Coverage, Finale, Workbench } from "../components/feature-sections";
import { agreement, corpus, shikiRange } from "../components/homepage-data";
import { Architecture, Explainer, Overview, Prepared, Speed } from "../components/story-sections";
import { grammarCount } from "../data/grammar-catalog";
import { nodeVersion, releaseLine, rustVersion, themeCount } from "../version";

// oxlint-disable-next-line react/only-export-components -- Ardo reads route metadata.
export const meta: ArdoMetaFunction = () => [
  { title: "Ferriki — Shiki-compatible syntax highlighting in native Rust" },
  {
    name: "description",
    content:
      "Ferriki highlights code with VS Code’s TextMate grammars and themes in native Rust: Shiki-style HTML calls for Node.js, a Rust crate, and a Vite adapter that ships finished HTML.",
  },
];
// oxlint-disable-next-line react/only-export-components -- Ardo reads the route layout.
export const handle = { layout: "bare" };

const member = family.find((entry) => entry.name === "ferriki");
if (member === undefined) throw new Error("Ferriki is missing from the family registry.");
const tool = member;

const installation = {
  label: "Installation",
  title: "Highlight your first block.",
  lead: (
    <>
      <p id="start">
        Use Node.js in a publishing script or a CMS worker, Rust inside your application, or Vite
        when you build a site.
      </p>
      <p>
        The first call downloads the grammars and themes it needs, checks them and keeps them on
        disk for the next run.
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

const heroCommands = installation.commands.map(({ value, label, command }) => ({
  id: value,
  label,
  command,
}));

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
        subtitle: "Shiki-compatible highlighting at native Rust speed.",
        pitch: (
          <>
            <p>
              For Node.js, Rust and Vite. Ferriki wrote the same HTML as Shiki for all{" "}
              {agreement.of} repository files we compared, and took less time overall than either
              Shiki engine across {corpus.languages} languages.
            </p>
            <MonoHeroInstall commands={heroCommands} />
          </>
        ),
        figures: [
          {
            value: shikiRange,
            label: `Ferriki’s time: Shiki’s WebAssembly engine on the same ${String(corpus.files)} files, Linux and macOS`,
            href: "#evidence",
          },
          {
            value: `${String(agreement.same)} / ${String(agreement.of)}`,
            label: "repository files with HTML identical to Shiki’s, byte for byte",
            href: "#compatibility",
          },
          {
            value: grammarCount,
            label: `grammars and ${String(themeCount)} themes, loaded on request`,
            href: "#coverage",
          },
          {
            value: "0",
            label: "grammars sent to the browser when Vite prepares your examples",
            href: "#build-time",
          },
        ],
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
        </MonoActions>
      }
      finale={<Finale />}
    >
      <Explainer />
      <MonoInterlude {...motion} />
      <Overview />
      <Speed />
      <Prepared />
      <Architecture />
      <Workbench />
      <Coverage />
      <Compatibility />
    </MonoProductPage>
  );
}
