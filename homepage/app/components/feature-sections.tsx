/* cspell:words syntect wooorm */
import { ArdoLink as Link } from "ardo/runtime";
import {
  MonoActions,
  MonoAside,
  MonoAsides,
  MonoChapter,
  MonoCredit,
  MonoEcosystemFinale,
  MonoPhotograph,
  MonoProofs,
  MonoSpread,
  MonoTerms,
  MonoWorkbench,
  type MonoWorkbenchTab,
} from "ferramenta-family/monografie";
import { finished, palette, register } from "ferramenta-family/photography/ferriki";
import { WORKSHOP } from "ferramenta-family/registry";

import { grammarCount } from "../data/grammar-catalog";
import { standardGroups } from "../data/grammar-groups";
import { shikiBaseline, textmateBaseline, textmateCases, themeCount } from "../version";
import { agreement, samples } from "./homepage-data";
import { BuildStage, CodeStage, EmbeddedStage, ThemeStage } from "./workbench-tabs";

const tabs: MonoWorkbenchTab[] = [
  {
    id: "embedded",
    label: "Embedded languages",
    meta: "Svelte · Markdown · TSX",
    content: <EmbeddedStage />,
  },
  { id: "themes", label: "Themes", meta: "One markup, any palette", content: <ThemeStage /> },
  { id: "build-time", label: "Vite build", meta: "HTML before it ships", content: <BuildStage /> },
  { id: "code", label: "Node.js and Rust", meta: "npm · crates.io", content: <CodeStage /> },
];

export function Workbench() {
  return (
    <MonoChapter
      id="workbench"
      label="Workbench"
      title="See what goes in and what comes out."
      photo={{ ...palette, position: "right" }}
      lead={
        <p>
          Every result here is real output of{" "}
          {`@ferriki/core ${samples.renderedWith["@ferriki/core"]}`}. Follow a file through its
          languages, switch its theme, or see what a Vite build leaves for the reader.
        </p>
      }
    >
      <MonoWorkbench label="Ferriki at work" tabs={tabs} />
      <MonoActions>
        <Link to="/guide/migrating-from-shiki">Migrate from Shiki</Link>
        <Link to="/guide/ferriki-and-syntect">Ferriki and syntect</Link>
        <Link to="/guide/api">API overview</Link>
      </MonoActions>
    </MonoChapter>
  );
}

export function Coverage() {
  return (
    <MonoChapter
      id="coverage"
      label="Language support"
      title={`${String(grammarCount)} grammars and ${String(themeCount)} themes, loaded on request.`}
      lead={
        <p>
          Ask for a language and Ferriki loads its grammar with the ones it needs. Missing yours?
          Register any TextMate grammar or VS Code theme as JSON.{" "}
          <Link to="/guide/languages-and-themes">Browse the catalog.</Link>
        </p>
      }
    >
      <MonoTerms
        columns={4}
        prose
        items={standardGroups.map((group) => ({
          term: `${group.title}, ${String(group.languages.length)}`,
          description: group.description,
        }))}
      />
    </MonoChapter>
  );
}

export function Compatibility() {
  return (
    <MonoChapter
      id="compatibility"
      label="Compatibility"
      title="Compared with Shiki byte by byte."
      photo={{ ...register, position: "left" }}
      lead={
        <>
          <p>
            A highlighter can look right in a screenshot and still break your site: one extra span,
            and your CSS or your snapshot tests stop matching.
          </p>
          <p>
            So we compare the markup itself. On {agreement.of} repository files, Ferriki wrote the
            same HTML as Shiki.
          </p>
        </>
      }
    >
      <MonoProofs
        items={[
          {
            label: "Repository files with HTML identical to Shiki’s",
            value: `${String(agreement.same)} / ${String(agreement.of)}`,
          },
          {
            label: `Tokenization cases from vscode-textmate ${textmateBaseline}`,
            value: `${String(textmateCases)} / ${String(textmateCases)}`,
          },
        ]}
      />
      <MonoCredit>
        HTML measured {agreement.measured} with Ferriki {agreement.ferriki} and Shiki{" "}
        {agreement.shiki} on its WebAssembly engine. Our tests also run Shiki {shikiBaseline}’s own
        cases unchanged and list every one we leave out.{" "}
        <Link to="/evidence/compatibility">Read the compatibility report.</Link>
      </MonoCredit>
      <MonoAsides>
        <MonoAside label="Ready for locked-down builds">
          <p>
            Each release pins its grammars and themes by SHA-256. Fill the cache ahead of time or
            point Ferriki at your own mirror, and builds run offline.
          </p>
        </MonoAside>
        <MonoAside label="Compiled data is optional">
          <p>
            If a compiled package is missing or fails its checks, Ferriki builds the scanners from
            the grammar. You lose the head start and keep the output.
          </p>
        </MonoAside>
        <MonoAside
          label="What Ferriki leaves out"
          links={<Link to="/guide/migrating-from-shiki">Check your migration</Link>}
        >
          <p>
            Node.js calls return HTML, with no HAST or token arrays. There is no browser runtime and
            no build for Intel Macs.
          </p>
        </MonoAside>
      </MonoAsides>
    </MonoChapter>
  );
}

/** Where Ferriki comes from: the projects it follows, and the page that proves it. */
function Provenance() {
  return (
    <div id="pipeline">
      <MonoSpread layout="balanced">
        <div>
          <h3>Standing on Shiki and vscode-textmate</h3>
          <p>
            <a href="https://shiki.style">Shiki</a> made VS Code’s grammars and themes usable on any
            website, and Ferriki follows its HTML API. The tokenizer is a Rust port of Microsoft’s{" "}
            <a href="https://github.com/microsoft/vscode-textmate">vscode-textmate</a>. Class-based
            output takes its idea from GitHub’s PrettyLights and wooorm’s{" "}
            <a href="https://github.com/wooorm/starry-night">starry-night</a>.
          </p>
          <p>
            Pattern matching runs on <a href="https://ferroni.dev">Ferroni</a>, our
            Oniguruma-compatible engine. Both upstream projects are MIT-licensed, and each grammar
            keeps its own license. Ferriki is available under MIT or Apache-2.0.
          </p>
          <p>
            We maintain Ferriki at {WORKSHOP.name} in {WORKSHOP.place}.
          </p>
        </div>
        <MonoPhotograph {...finished} placement="side" />
      </MonoSpread>
    </div>
  );
}

export function Finale() {
  return (
    <MonoEcosystemFinale
      product="ferriki"
      title="Made with Shiki’s ideas, at work in Ardo."
      lead={
        <p>
          Ferriki continues work that others started. Ardo, our documentation framework, uses it to
          highlight code, including the code in this site’s guides.
        </p>
      }
      provenance={<Provenance />}
      applicationsLead="Ardo renders Markdown with Ferromark and highlights its code with Ferriki."
    />
  );
}
