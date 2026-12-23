import { ArdoLink as Link } from "ardo/runtime";
import { MonoActions, MonoChapter, MonoSpread, MonoTerms } from "ferramenta-family/monografie";
import { grammar, proof } from "ferramenta-family/photography/ferriki";

import { corpus, memorySaved, memoryWorkload } from "./homepage-data";
import { CapabilityOverview, DiagnosticsDialog, FirstUseTable, Layers } from "./homepage-specimens";
import { SpeedChart } from "./speed-chart";
import { TokenRegister } from "./token-register";

export function Explainer() {
  return (
    <MonoChapter
      id="sample"
      label="Syntax highlighting"
      title="One file, three languages, every token named."
      photo={{ ...proof, position: "right" }}
      lead={
        <>
          <p>
            Below, a variable sits inside a greeting, inside a script, inside an HTML page. A
            highlighter that loses track paints the whole greeting as one string.
          </p>
          <p>
            Ferriki reads the same TextMate grammars as VS Code. They name every piece of code by
            its context, and the theme turns each name into a color.
          </p>
        </>
      }
    >
      <TokenRegister />
    </MonoChapter>
  );
}

export function Overview() {
  return (
    <MonoChapter
      id="capabilities"
      label="Overview"
      title="Keep your grammars and themes. Replace the engine."
      lead={
        <p>
          Shiki brought editor-grade highlighting to the web. Ferriki keeps its familiar HTML calls
          and moves the work underneath into native Rust.
        </p>
      }
    >
      <CapabilityOverview />
    </MonoChapter>
  );
}

export function Speed() {
  return (
    <MonoChapter
      id="evidence"
      label="Performance"
      title="Faster than both Shiki engines."
      lead={
        <p>
          A documentation build highlights every example again, and a live preview does it while you
          type. We timed the same {corpus.files} files in {corpus.languages} languages. Prism was
          quicker still, with simpler grammars that tell fewer parts of the code apart.
        </p>
      }
    >
      <SpeedChart />
      <MonoSpread layout="balanced">
        <div>
          <h3>Where the time goes</h3>
          <p>
            Ferriki matches patterns in native Rust. Shiki runs Oniguruma in WebAssembly or
            translates the patterns to JavaScript.{" "}
            <Link to="/guide/ferriki-vs-prism">Compare the colors with Prism’s.</Link>
          </p>
        </div>
        <div>
          <h3>{memorySaved}% less memory</h3>
          <p>
            After {memoryWorkload.renders} renders of {memoryWorkload.files} repository files, the
            Ferriki process used about {memorySaved}% less memory than Shiki’s WebAssembly engine on
            Linux and macOS.
          </p>
        </div>
      </MonoSpread>
    </MonoChapter>
  );
}

const steps = [
  {
    term: "Compile",
    description:
      "We compile the fixed patterns and build their scanners with each language package.",
  },
  {
    term: "Download",
    description: "Ferriki fetches only the languages you request and the ones they depend on.",
  },
  { term: "Cache", description: "Verified packages stay on disk between builds." },
  {
    term: "Restore",
    description: "A new process loads the finished scanners and starts highlighting.",
  },
];

export function Prepared() {
  return (
    <MonoChapter
      id="prepared-regex"
      label="Prepared grammars"
      title="The regexes arrive compiled."
      photo={{ ...grammar, position: "left" }}
      lead={
        <>
          <p>
            A grammar can hold hundreds of regular expressions. Normally every new process compiles
            them again before the first line gets a color.
          </p>
          <p>
            Ferriki’s language packages carry that work with them. The first HTML arrives in about
            half the time it takes to build the same scanners from source.
          </p>
        </>
      }
    >
      <MonoTerms items={steps} prose />
      <FirstUseTable />
      <MonoSpread layout="balanced">
        <div>
          <h3>What it costs</h3>
          <p>
            The packages are larger. TypeScript with its dependencies is a 4.65 MB download instead
            of 539.1 kB, so keep the cache between builds.{" "}
            <a href="https://sebastian-software.de/">Sebastian Software</a> currently covers the CDN
            costs.
          </p>
        </div>
        <div>
          <h3>What stays dynamic</h3>
          <p>
            Some patterns depend on text captured a moment earlier, such as the end of a heredoc.
            Those still compile where they run, so the grammar behaves the same.
          </p>
        </div>
      </MonoSpread>
      <MonoActions>
        <DiagnosticsDialog />
        <Link to="/evidence/benchmarks#shared-language-packages">Compare sizes by language</Link>
      </MonoActions>
    </MonoChapter>
  );
}

export function Architecture() {
  return (
    <MonoChapter
      id="architecture"
      label="Architecture"
      title="Native from the regex to the HTML."
      lead={
        <p>
          No layer calls into WebAssembly, and none rewrites your grammar’s patterns as JavaScript
          regular expressions. In Node.js, JavaScript loads the addon, fetches the packages and runs
          your transformers.
        </p>
      }
    >
      <Layers />
    </MonoChapter>
  );
}
