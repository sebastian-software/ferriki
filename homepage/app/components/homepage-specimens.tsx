import { useState } from "ardo/react";
import { ArdoLink as Link } from "ardo/runtime";
import {
  MonoCapabilityGrid,
  type MonoCapabilityItem,
  monoGhostButton,
  type MonoLayerItem,
  MonoLayerStack,
  MonoModal,
  MonoTableViewport,
  MonoVerdict,
  MonoWide,
} from "ferramenta-family/monografie";

import { grammarCount } from "../data/grammar-catalog";
import { shikiBaseline, textmateBaseline, textmateCases, themeCount } from "../version";
import {
  agreement,
  firstUse,
  firstUseDocuments,
  formatMs,
  platforms,
  samples,
  shikiRange,
} from "./homepage-data";

/* ---------- The overview ---------- */

const capabilities: MonoCapabilityItem[] = [
  {
    tag: "Speed",
    title: "A fraction of Shiki’s time",
    summary:
      "Grammars run in native Rust. Shiki’s WebAssembly engine took several times as long for the same files.",
    meta: `${shikiRange} vs. Shiki WASM`,
    href: "#evidence",
  },
  {
    tag: "Compatibility",
    title: "The same HTML as Shiki",
    summary:
      "Keep your codeToHtml calls, themes and transformers. We compare the markup byte for byte.",
    meta: `${String(agreement.same)} / ${String(agreement.of)} files identical`,
    href: "#compatibility",
  },
  {
    tag: "First run",
    title: "Regexes arrive compiled",
    summary:
      "Language packages carry compiled patterns and ready-made scanners, so a new process skips that work.",
    meta: "First HTML in about half the time",
    href: "#prepared-regex",
  },
  {
    tag: "Grammars",
    title: "Follows every language switch",
    summary:
      "CSS in a style tag, SQL in a fence, HTML in a template literal: the colors change where the language does.",
    meta: `${String(grammarCount)} grammars`,
    href: "#embedded",
  },
  {
    tag: "Themes",
    title: "Dark mode is one attribute",
    summary:
      "Highlight once and let a stylesheet switch between VS Code themes, or restyle any scope yourself.",
    meta: `${String(themeCount)} themes`,
    href: "#themes",
  },
  {
    tag: "Vite",
    title: "Readers download the result",
    summary:
      "Write the example in your component. The build turns it into HTML and leaves the grammars behind.",
    meta: "No browser highlighter",
    href: "#build-time",
  },
];

export function CapabilityOverview() {
  return <MonoCapabilityGrid label="What Ferriki does" items={capabilities} />;
}

/* ---------- Prepared packages ---------- */

export function FirstUseTable() {
  return (
    <MonoWide>
      <MonoTableViewport aria-label="First use in a new process">
        <table className="mono-table fk-table fk-first-use">
          <caption>
            Loading, setup and highlighting {firstUseDocuments} repository files in a new process,
            with the downloads already cached. Lower is faster.
          </caption>
          <thead>
            <tr>
              <th scope="col">Highlighter</th>
              {platforms.map((platform) => (
                <th key={platform.id} scope="col" className="mono-num">
                  {platform.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {firstUse.map((row) => (
              <tr key={row.id}>
                <th scope="row">{row.label}</th>
                {row.values.map((value, index) => (
                  <td key={platforms[index].id} className="mono-num">
                    {formatMs(value)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </MonoTableViewport>
    </MonoWide>
  );
}

type Diagnostics = (typeof samples.prepared)["prepared"];
const fields: Array<[keyof Diagnostics, string]> = [
  ["mode", "Regex mode"],
  ["preparedArchives", "Prepared archives opened"],
  ["loadedPreparedGroups", "Scanner groups restored"],
  ["staticScanners", "Scanners in use"],
  ["invalidPreparedGroups", "Groups rejected"],
  ["assemblyFallbacks", "Fallbacks to source"],
];

function DiagnosticsTable() {
  const { prepared } = samples;
  return (
    <MonoTableViewport aria-label="Scanner diagnostics">
      <table className="mono-table fk-table">
        <thead>
          <tr>
            <th scope="col">Diagnostic</th>
            <th scope="col" className="mono-num">
              Prepared, the default
            </th>
            <th scope="col" className="mono-num">
              From grammar source
            </th>
          </tr>
        </thead>
        <tbody>
          {fields.map(([key, label]) => (
            <tr key={key}>
              <th scope="row">{label}</th>
              <td className="mono-num">{String(prepared.prepared[key])}</td>
              <td className="mono-num">{String(prepared.source[key])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </MonoTableViewport>
  );
}

/** What `getRegexDiagnostics()` reports for the opening specimen, with and without the packages. */
export function DiagnosticsDialog() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={monoGhostButton}
        onClick={() => {
          setOpen(true);
        }}
      >
        See the scanner counts
      </button>
      <MonoModal
        open={open}
        title="One file, two ways to start"
        subtitle="What getRegexDiagnostics() reports after highlighting the HTML example."
        onClose={() => {
          setOpen(false);
        }}
      >
        <DiagnosticsTable />
        <MonoVerdict>
          Both highlighters returned the same HTML for the {samples.prepared.file} file above.
        </MonoVerdict>
      </MonoModal>
    </>
  );
}

/* ---------- Architecture ---------- */

const layers: MonoLayerItem[] = [
  {
    code: "L1",
    role: "Regex core",
    title: "Ferroni finds the matches",
    metric: "Rust",
    status: "No WebAssembly",
    chips: ["Oniguruma-compatible", "Multi-pattern scanner", "No translation to JavaScript RegExp"],
    tone: "core",
  },
  {
    code: "L2",
    role: "TextMate tokenizer",
    title: "The grammar rules from VS Code",
    metric: `${String(textmateCases)} / ${String(textmateCases)}`,
    status: "Upstream cases",
    chips: [
      `Port of vscode-textmate ${textmateBaseline}`,
      "Embedded languages",
      "Grammar injections",
      "Scope stacks across lines",
    ],
    tone: "standard",
  },
  {
    code: "L3",
    role: "Language packages",
    title: "Grammars with their scanners built",
    metric: `${String(grammarCount)} + ${String(themeCount)}`,
    status: "Grammars + themes",
    chips: [
      "Compiled regex programs",
      "Static scanner automata",
      "SHA-256 pinned",
      "Cached on disk",
    ],
    tone: "optional",
  },
  {
    code: "L4",
    role: "Your code",
    title: "Shiki-style calls, a crate, a Vite plugin",
    metric: `${String(agreement.same)} / ${String(agreement.of)}`,
    status: "Same HTML as Shiki",
    chips: ["codeToHtml", "codeToHtmlWithCss", "ferriki on crates.io", "@ferriki/vite macros"],
    tone: "ecosystem",
  },
];

export function Layers() {
  return (
    <MonoLayerStack
      label="Ferriki from the regex engine to your code"
      layers={layers}
      footerText={`The tokenizer cases come from vscode-textmate ${textmateBaseline}; the HTML calls are tested against Shiki ${shikiBaseline}.`}
      footerActions={
        <Link to="/evidence/compatibility" className="fk-link">
          How compatibility is tested →
        </Link>
      }
    />
  );
}
