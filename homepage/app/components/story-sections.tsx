import { ArdoLink as Link } from "ardo/runtime";
import {
  MonoChapter,
  MonoCredit,
  MonoDisclosure,
  MonoSpread,
  MonoTerms,
} from "ferramenta-family/monografie";
import { grammar, proof } from "ferramenta-family/photography/ferriki";

import { corpus, memorySaved, memoryWorkload } from "./homepage-data";
import { DiagnosticsCards, FirstUseTable, MacroSheets } from "./homepage-specimens";
import { SpeedChart } from "./speed-chart";
import { TokenRegister } from "./token-register";

export function Explainer() {
  return (
    <MonoChapter
      id="sample"
      label="Syntax highlighting"
      title="What color is a name?"
      photo={{ ...proof, position: "right" }}
      lead={
        <>
          <p>
            In <code>let size = 24</code>, color separates the keyword from the value. Now put a
            variable inside a greeting, inside a script, inside HTML. How does the editor know where
            the string stops and the variable begins?
          </p>
          <p>
            Get it wrong and a reader sees a variable colored like plain text, or a whole script
            colored like one long string. Editors answer the question with TextMate grammars, which
            track the context from one line to the next. Ferriki runs the same kind of grammar, with
            a tokenizer ported from the one inside VS Code, and writes the result as HTML.
          </p>
        </>
      }
    >
      <MonoSpread layout="balanced">
        <div>
          <h3>First, read the context.</h3>
          <p>
            A TextMate grammar gives each piece of code a name, called a scope. In the example
            below, <code>name</code> lives inside a JavaScript template expression. The surrounding
            text belongs to a string.
          </p>
        </div>
        <div>
          <h3>Then, apply the theme.</h3>
          <p>
            Shiki brought the grammars and themes used in VS Code to the web. Ferriki reads them in
            Rust. Select a token to follow its path from the outer HTML document to the rule that
            gives it a color.
          </p>
        </div>
      </MonoSpread>
      <TokenRegister />
    </MonoChapter>
  );
}

export function Speed() {
  return (
    <MonoChapter
      id="evidence"
      label="Performance"
      bridge="Tracing every token through its grammar takes work, and a site repeats it for every example."
      title="Every code block adds up."
      align="end"
      lead={
        <>
          <p>
            Every rebuild of a documentation site highlights every example again. With a few blocks
            nobody notices. With hundreds of examples across a site, or a preview that rebuilds
            while you write, the highlighter’s share of the wait starts to show.
          </p>
          <p>
            We timed the same {corpus.files} files in {corpus.languages} languages, each as a short
            example and a large file, with every highlighter already loaded. Ferriki took less time
            overall than either Shiki engine. Prism was quicker, with simpler grammars that tell
            fewer parts of the code apart.{" "}
            <Link to="/guide/ferriki-vs-prism">See where the colors differ.</Link>
          </p>
        </>
      }
    >
      <SpeedChart />
      <MonoSpread layout="balanced">
        <div>
          <h3>Where the time goes</h3>
          <p>
            Ferriki matches patterns in native Rust. Shiki runs Oniguruma in WebAssembly or
            translates patterns to JavaScript. Compare Linux and macOS above to see how long each
            engine took to highlight the same files.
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
      "Ferroni compiles static patterns and prepares scanners when a language package is built.",
  },
  {
    term: "Download",
    description:
      "Ferriki fetches the packages for the languages you request and their dependencies.",
  },
  { term: "Cache", description: "Verified downloads stay on disk between builds." },
  {
    term: "Restore",
    description:
      "A fresh process restores the scanners. Patterns that need captured text still compile locally.",
  },
];

export function Prepared() {
  return (
    <MonoChapter
      id="prepared-regex"
      label="Prepared grammars"
      bridge="Some of that time passes before the first line gets a color."
      title="Start with the rollers set."
      photo={{ ...grammar, position: "left" }}
      lead={
        <>
          <p>
            A grammar can contain hundreds of regular expressions, and each one has to be compiled
            before it can match anything. A highlighter that prepares them itself pays that cost in
            every new process, before the first line gets its colors.
          </p>
          <p>
            Ferriki moves the work to the moment a language package is built. A new process restores
            the prepared scanners from the disk cache instead of compiling them again, and the
            grammar keeps its behavior. The price is a larger download, covered at the end of this
            chapter.
          </p>
        </>
      }
    >
      <MonoTerms items={steps} prose />
      <div>
        <h3>What happens on the first call?</h3>
        <p>
          Two fresh highlighters read the HTML example above. Compare how many patterns each one has
          to compile. The timings start with the downloads already in the cache.
        </p>
      </div>
      <DiagnosticsCards />
      <FirstUseTable />
      <MonoDisclosure summary="What does preparation cost?">
        <p>
          The prepared package is a larger download and uses more disk space. If a package is
          missing, Ferriki can fall back to the grammar source.{" "}
          <Link to="/evidence/benchmarks#shared-language-packages">
            Compare download sizes by language.
          </Link>
        </p>
        <MonoCredit>
          <a href="https://sebastian-software.de/">Sebastian Software</a> currently covers Ferriki’s
          CDN costs.
        </MonoCredit>
      </MonoDisclosure>
    </MonoChapter>
  );
}

export function BuildTime() {
  return (
    <MonoChapter
      id="build-time"
      label="Vite"
      bridge="All of that work can happen before your reader opens the page."
      title="Print once. Read anywhere."
      lead={
        <>
          <p>
            The best place for a code example is beside the component that explains it. Highlight it
            in the browser, though, and every reader downloads grammars and runs a highlighter
            before the example gets its colors.
          </p>
          <p>
            With the Vite 8 adapter, Ferriki highlights the example during the build and replaces it
            with finished HTML and CSS. The reader downloads no grammar and runs no highlighter;
            React’s <code>&lt;Code /&gt;</code> keeps only a small module that displays the prepared
            block. Compare the source and the output below.
          </p>
        </>
      }
    >
      <MacroSheets />
      <MonoSpread layout="balanced">
        <div>
          <h3>Inside a Vite build</h3>
          <p>
            The adapter finds <code>code()</code> calls and <code>&lt;Code /&gt;</code> elements in
            your components and replaces them with the prepared markup. Their language and source
            must be literal. The macro cannot evaluate a variable, so anything dynamic fails the
            build and names the file and position.
          </p>
        </div>
        <div>
          <h3>Choose when to render</h3>
          <p>
            Use the <Link to="/guide/build-time-macros">Vite 8 adapter</Link> for fixed examples.
            For code that arrives with a request, call Ferriki from Node.js or Rust on the server.
            The guide also covers server rendering and where the stylesheets go.
          </p>
        </div>
      </MonoSpread>
    </MonoChapter>
  );
}
