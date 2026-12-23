import { useId, useState } from "ardo/react";
import { ArdoLink as Link } from "ardo/runtime";
import { MonoStagePair, MonoSubBar } from "ferramenta-family/monografie";

import { nodeVersion, rustVersion } from "../version";
import { samples } from "./homepage-data";
import { Rendered } from "./rendered";

/* The workbench's four stages. Every pane is real output of the published
   packages, rendered by scripts/render-homepage-samples.mjs. All variants stay
   mounted, so the prerendered page and its checks can read them. */

/* ---------- Embedded languages ---------- */

const embeddedNotes: Record<string, string> = {
  svelte:
    "TypeScript in the script, expressions in the markup, CSS in the style block: each part gets the colors of its own grammar.",
  markdown:
    "The fences name their languages, and Ferriki colors each with the matching grammar once that language is loaded.",
  styled:
    "The template literal is CSS until the interpolation switches back to TypeScript, and then it is CSS again.",
};

export function EmbeddedStage() {
  const { embedded } = samples;
  const [selected, setSelected] = useState(embedded[0].id);
  return (
    <div className="fk-stage">
      <MonoSubBar
        label="Embedded language example"
        value={selected}
        onChange={setSelected}
        options={embedded.map(({ id, label }) => ({ id, label }))}
        link={{ href: "/guide/languages-and-themes", label: "All languages →" }}
      />
      {embedded.map((sample) => (
        <MonoStagePair
          key={sample.id}
          hidden={sample.id !== selected}
          leftTitle="Your file"
          leftMeta={sample.file}
          leftBody={
            <pre className="fk-plain" tabIndex={0} aria-label={`Source of ${sample.file}`}>
              {sample.source}
            </pre>
          }
          rightTitle="Highlighted by Ferriki"
          rightMeta={samples.code.theme}
          rightBody={<Rendered html={sample.html} />}
          caption={embeddedNotes[sample.id]}
        />
      ))}
    </div>
  );
}

/* ---------- Themes as a stylesheet ---------- */

const looks = [
  { id: "dark", label: "GitHub Dark", theme: "dark", strings: "theme" },
  { id: "light", label: "GitHub Light", theme: "light", strings: "theme" },
  { id: "monokai", label: "Monokai", theme: "monokai", strings: "theme" },
  { id: "page", label: "Your CSS on top", theme: "dark", strings: "page" },
] as const;

export function ThemeStage() {
  const id = useId().replaceAll(":", "");
  const [selected, setSelected] = useState<(typeof looks)[number]["id"]>("dark");
  const look = looks.find((entry) => entry.id === selected) ?? looks[0];
  const { themes } = samples;
  return (
    <div className="fk-stage">
      <MonoSubBar
        label="Theme"
        value={selected}
        onChange={setSelected}
        options={looks.map(({ id: value, label }) => ({ id: value, label }))}
        link={{ href: "/guide/class-highlighting", label: "Class-based themes →" }}
      />
      {/* The generated rules come with the sample; the one override is the page's own. */}
      <style>{`${themes.css}
[data-fk-sample="${id}"][data-fk-strings="page"] .tok-string { color: inherit; }`}</style>
      <MonoStagePair
        leftTitle="One call, three themes"
        leftMeta="codeToHtmlWithCss"
        leftBody={<Rendered html={themes.callHtml} bare />}
        rightTitle="The same markup"
        rightMeta={`data-ferriki-theme="${look.theme}"`}
        rightBody={
          <div
            className="fk-theme-sample"
            data-fk-sample={id}
            data-ferriki-theme={look.theme}
            data-fk-strings={look.strings}
          >
            <Rendered html={themes.html} />
          </div>
        }
        caption={
          look.strings === "page"
            ? "One extra rule, .tok-string { color: inherit }, and the strings follow the text around them."
            : "The buttons change one attribute. The tokens stay in place and nothing is highlighted again."
        }
      />
    </div>
  );
}

/* ---------- Build time ---------- */

export function BuildStage() {
  const { macro } = samples;
  return (
    <MonoStagePair
      leftTitle="In your component"
      leftMeta={macro.id.replace(/^\//, "")}
      leftBody={<Rendered html={macro.sourceHtml} bare />}
      rightTitle="In the built page"
      rightMeta="prepared HTML"
      rightBody={<Rendered html={macro.preparedHtml} />}
      caption={
        <>
          Vite replaces the component with the finished block. The language and source must be
          literal; anything dynamic fails the build with its file and position.{" "}
          <Link to="/guide/build-time-macros">Set up the Vite 8 adapter&nbsp;→</Link>
        </>
      }
    />
  );
}

/* ---------- Node.js and Rust ---------- */

const runtimes = [
  { id: "node", label: "Node.js" },
  { id: "rust", label: "Rust" },
] as const;

export function CodeStage() {
  const [selected, setSelected] = useState<(typeof runtimes)[number]["id"]>("node");
  const { code } = samples;
  return (
    <div className="fk-stage">
      <MonoSubBar
        label="Runtime for the example"
        value={selected}
        onChange={setSelected}
        options={runtimes}
        link={
          selected === "node"
            ? { href: "/guide/getting-started", label: "Node.js guide →" }
            : { href: "/rust/getting-started", label: "Rust guide →" }
        }
      />
      <MonoStagePair
        hidden={selected !== "node"}
        leftTitle="Your program"
        leftMeta={code.node.file}
        leftBody={<Rendered html={code.node.html} bare />}
        rightTitle="The HTML it prints"
        rightMeta={code.theme}
        rightBody={<Rendered html={code.node.output} />}
        caption={`Node.js ${nodeVersion} or newer on Linux, Windows and Apple Silicon. Keep one highlighter and later calls are synchronous.`}
      />
      <MonoStagePair
        hidden={selected !== "rust"}
        leftTitle="Your program"
        leftMeta={code.rust.file}
        leftBody={<Rendered html={code.rust.html} bare />}
        rightTitle="The HTML it prints"
        rightMeta={code.theme}
        rightBody={<Rendered html={code.rust.output} />}
        caption={`Rust ${rustVersion} or newer, with no Node.js in the process. The crate also returns the tokens themselves.`}
      />
    </div>
  );
}
