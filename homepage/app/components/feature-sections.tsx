/* cspell:words syntect */
import { ArdoLink as Link } from "ardo/runtime";
import {
  MonoActions,
  MonoApplications,
  MonoAside,
  MonoAsides,
  MonoChapter,
  MonoCredit,
  MonoProofs,
  MonoSpread,
  MonoTerms,
} from "ferramenta-family/monografie";
import { finished, palette, register } from "ferramenta-family/photography/ferriki";
import { family, WORKSHOP } from "ferramenta-family/registry";

import { grammarCount } from "../data/grammar-catalog";
import { standardGroups } from "../data/grammar-groups";
import { nodeVersion, rustVersion, themeCount } from "../version";
import { agreement } from "./homepage-data";
import { CodeCards, Company, ThemeSwitch } from "./homepage-specimens";

export function Themes() {
  return (
    <MonoChapter
      id="themes"
      label="Themes"
      bridge="The finished HTML still leaves one choice to the reader: light or dark."
      title="Change the ink. Keep the type."
      photo={{ ...palette, position: "right" }}
      tone="graphite"
      lead={
        <>
          <p>
            A reader switches to dark mode. If every token carries a single color in an inline
            style, that color was fixed the moment the HTML was written. Unless you rendered a light
            and dark pair up front, the code block stays in the old theme while the page around it
            changes.
          </p>
          <p>
            With class-based output, Ferriki writes the tokens once with classes that name their
            grammar scopes, and a stylesheet supplies the colors. Change the stylesheet and the same
            markup takes on a new theme, without highlighting again. Try three themes on the same
            TypeScript function.
          </p>
        </>
      }
    >
      <ThemeSwitch />
      <MonoAsides>
        <MonoAside label="One fixed look">
          <p>
            Inline styles put the color on each token. That makes a self-contained snippet easy to
            paste into any page, with no stylesheet to carry along. It is what{" "}
            <code>codeToHtml</code> returns by default.
          </p>
        </MonoAside>
        <MonoAside
          label="Several looks, one block"
          links={<Link to="/guide/class-highlighting">See the stylesheet</Link>}
        >
          <p>
            Use <code>codeToHtmlWithCss</code> to get token classes and theme rules. Switch a single
            attribute to change the palette, or override just the strings with your own CSS.
          </p>
        </MonoAside>
      </MonoAsides>
    </MonoChapter>
  );
}

export function Code() {
  return (
    <MonoChapter
      id="code"
      label="Node.js and Rust"
      bridge="So far the page has shown results. Here are the calls behind them."
      title="Two ways to print a line."
      align="end"
      lead={
        <>
          <p>
            If you use Shiki, you already know the shape of the Node.js calls: create a highlighter,
            choose a theme and call <code>codeToHtml</code>. For HTML output, moving an existing
            script over is usually a change of import.
          </p>
          <p>
            Behind the same calls, Ferriki runs a native addon instead of WebAssembly or translated
            patterns, so there is no engine to choose and no browser build. The Node.js package
            returns HTML; if your integration reads HAST or token arrays, that part needs another
            path. A Rust application can skip Node.js and use the crate, which also returns tokens.
          </p>
        </>
      }
    >
      <CodeCards rust={rustVersion} node={nodeVersion} />
      <MonoSpread layout="balanced">
        <div>
          <h3>From Node.js</h3>
          <p>
            The npm package brings the native binary for Linux, Apple Silicon Macs and Windows;
            Intel Macs are not supported. Keep your themes, transformers and decorations as you move
            an existing publishing script across.
          </p>
        </div>
        <div>
          <h3>From Rust</h3>
          <p>
            Enable the <code>remote</code> feature to fetch the same release-pinned grammars and
            themes. The crate runs without Node.js.
          </p>
        </div>
      </MonoSpread>
      <MonoActions>
        <Link to="/guide/migrating-from-shiki">Migrate from Shiki</Link>
        <Link to="/guide/ferriki-and-syntect">Ferriki and syntect</Link>
        <Link to="/guide/api">API overview</Link>
      </MonoActions>
    </MonoChapter>
  );
}

export function Compatibility() {
  return (
    <MonoChapter
      id="compatibility"
      label="Compatibility"
      bridge="Familiar calls only help if they return the same markup."
      title="Compare the output, byte by byte."
      photo={{ ...register, position: "left" }}
      lead={
        <>
          <p>
            A new highlighter can look right in a screenshot and still change your pages. A
            different class, an extra span or a reordered attribute can break the CSS you wrote for
            the old markup, or fail your snapshot tests.
          </p>
          <p>
            So we compare markup, not pixels. On {agreement.of} repository files, Ferriki produced
            the same HTML as Shiki, byte for byte. The comparison covers the HTML calls Ferriki
            supports; the notes below say how the rest of Shiki’s behavior is checked, and what is
            left out.
          </p>
        </>
      }
    >
      <MonoProofs
        items={[
          {
            label: "Repository files with HTML identical to Shiki’s",
            value: `${agreement.same} / ${agreement.of}`,
          },
        ]}
      />
      <MonoCredit>
        Measured {agreement.measured} with Ferriki {agreement.ferriki} and Shiki {agreement.shiki},
        using Oniguruma in WebAssembly as Shiki’s engine.
      </MonoCredit>
      <MonoSpread layout="balanced">
        <div>
          <h3>Check the HTML</h3>
          <p>
            The repository keeps a pinned copy of Shiki’s tests and runs the applicable cases
            unchanged. The compatibility report lists exclusions and the reason for each one.
          </p>
        </div>
        <div>
          <h3>Check the grammar</h3>
          <p>
            Ferriki’s Rust tokenizer is a port of vscode-textmate, the library inside VS Code. Its
            own test cases check how nested languages and grammar rules interact.{" "}
            <Link to="/evidence/compatibility">Inspect the tests.</Link>
          </p>
        </div>
      </MonoSpread>
    </MonoChapter>
  );
}

export function Coverage() {
  return (
    <MonoChapter
      id="coverage"
      label="Language support"
      bridge="Real files rarely stay in one language."
      title="One file, several languages."
      lead={
        <>
          <p>
            A Vue component contains markup, CSS and JavaScript. A Markdown file contains fenced
            code in whatever language its author chose. Unless the highlighter follows each switch,
            the embedded code comes out as plain text.
          </p>
          <p>
            Ferriki follows the language at each position, as the grammar describes it, and loads
            only the languages you request plus the grammars they depend on. The standard packages
            cover {grammarCount} grammars and {themeCount} themes.
          </p>
        </>
      }
    >
      <MonoTerms
        columns={3}
        prose
        items={standardGroups.map((group) => ({
          term: `${group.title}, ${group.languages.length}`,
          description: group.description,
        }))}
      />
      <MonoSpread layout="balanced">
        <div>
          <h3>Use the standard packages</h3>
          <p>
            Some grammars exist only to help another language. The expressions in an Angular
            template load with the grammar that needs them.
          </p>
        </div>
        <div>
          <h3>Bring your own</h3>
          <p>
            Register grammars and themes as JSON, including embedded languages and injections.{" "}
            <Link to="/guide/languages-and-themes">Browse the catalog.</Link>
          </p>
        </div>
      </MonoSpread>
    </MonoChapter>
  );
}

export function Family() {
  const member = family.find((entry) => entry.name === "ferriki");
  return (
    <MonoChapter
      id="pipeline"
      label="In production"
      bridge="Every example so far was printed by the same engine."
      title="The page in your hands."
      photo={{ ...finished, position: "right" }}
      lead={
        <>
          <p>
            Every highlighted example on this page came from Ferriki, and so did the code blocks in
            this site’s guides. Ardo, the documentation framework that builds the site, uses Ferriki
            for syntax highlighting and Ferromark for Markdown.
          </p>
          <p>
            Ferriki itself runs on Ferroni, an Oniguruma-compatible regular expression engine
            written in Rust. We maintain Ferriki at {WORKSHOP.name} in {WORKSHOP.place}.
          </p>
        </>
      }
    >
      <Company />
      <MonoApplications engine="ferriki" />
      <MonoCredit>{member?.proof} Ferriki is available under MIT or Apache-2.0.</MonoCredit>
    </MonoChapter>
  );
}
