import { useState } from "ardo/react";
import { MonoStagePair, MonoSubBar, MonoWide } from "ferramenta-family/monografie";

import { samples } from "./homepage-data";

/* The opening specimen: one HTML file with CSS and JavaScript inside it, as
   Ferriki's token stream. Pointing at a token, or choosing one of the
   examples, shows the scope path the grammar gave it and the theme's color. */

const { register } = samples;
type Position = { line: number; token: number };
type RegisterToken = { content: string; color: string; fontStyle?: number; path: number };
const lines: RegisterToken[][] = register.lines;

/** The first token whose innermost scope starts with `scope`, inside `within` when given. */
function find(scope: string, within?: string): Position {
  for (const [line, tokens] of lines.entries()) {
    for (const [token, entry] of tokens.entries()) {
      const path = register.paths[entry.path];
      if (
        path.at(-1)?.startsWith(scope) === true &&
        (within === undefined || path.includes(within))
      )
        return { line, token };
    }
  }
  throw new Error(`The register sample has no ${scope} token`);
}

const examples = [
  {
    id: "expression",
    label: "Template expression",
    at: find("variable.other.readwrite.js", "meta.template.expression.js"),
  },
  { id: "string", label: "JavaScript string", at: find("string.quoted.double.js") },
  { id: "property", label: "CSS property", at: find("support.type.property-name.css") },
  {
    id: "attribute",
    label: "HTML attribute",
    at: find("entity.other.attribute-name.html", "meta.attribute.data-x.data-name.html"),
  },
];

const same = (a: Position, b: Position) => a.line === b.line && a.token === b.token;

/** TextMate's bit field: 1 is italic, 2 is bold. */
const tokenStyle = ({ color, fontStyle = 0 }: RegisterToken) => ({
  color,
  fontStyle: fontStyle % 2 === 1 ? "italic" : undefined,
  fontWeight: fontStyle >= 2 ? 700 : undefined,
});

/* The fixed output, each line and token with a stable id from its position. */
const rows = lines.map((tokens, line) => ({
  id: `line-${String(line + 1)}`,
  tokens: tokens.map((entry, token) => ({
    ...entry,
    id: `${String(line + 1)}:${String(token + 1)}`,
    style: tokenStyle(entry),
    at: { line, token },
  })),
}));

function Readout({ at }: { at: Position }) {
  const token = lines[at.line][at.token];
  const path = register.paths[token.path];
  return (
    <div className="fk-readout">
      <p className="fk-readout-token">
        <code style={tokenStyle(token)}>{token.content.trim()}</code>
      </p>
      <ol className="fk-scopes">
        {path.map((scope, index) => (
          <li key={scope} data-innermost={index === path.length - 1 ? "" : undefined}>
            {scope}
          </li>
        ))}
      </ol>
      <p className="fk-readout-color">
        <span className="fk-swatch" style={{ background: token.color }} aria-hidden="true" />
        {register.theme} gives it <code>{token.color}</code>
      </p>
    </div>
  );
}

type TokensProps = { active: Position; onActive: (position: Position) => void };

/** The highlighted source, one span per token; pointing at a token selects it. */
function Tokens({ active, onActive }: TokensProps) {
  // Scrolls sideways on a phone; focusable so the keyboard can scroll it too.
  return (
    <pre
      className="fk-tokens fk-grounded"
      tabIndex={0}
      aria-label="Highlighted source of index.html"
      style={{ background: register.background }}
    >
      {rows.map((row) => (
        <span className="fk-line" key={row.id}>
          {row.tokens.map((token) =>
            token.content.trim() === "" ? (
              <span key={token.id}>{token.content}</span>
            ) : (
              <span
                key={token.id}
                className="fk-token"
                data-active={same(active, token.at) ? "" : undefined}
                style={token.style}
                onPointerEnter={() => {
                  onActive(token.at);
                }}
              >
                {token.content}
              </span>
            ),
          )}
        </span>
      ))}
    </pre>
  );
}

export function TokenRegister() {
  const [active, setActive] = useState<Position>(examples[0].at);
  const chosen = examples.find((example) => same(example.at, active))?.id ?? "";
  return (
    <MonoWide className="fk-stage fk-register">
      <MonoSubBar
        label="Show a token"
        value={chosen}
        options={examples.map(({ id, label }) => ({ id, label }))}
        onChange={(value) => {
          const example = examples.find((entry) => entry.id === value);
          if (example !== undefined) setActive(example.at);
        }}
        link={{ href: "/guide/languages-and-themes", label: "How grammars nest →" }}
      />
      <MonoStagePair
        leftTitle="Highlighted by Ferriki"
        leftMeta={register.file}
        leftBody={<Tokens active={active} onActive={setActive} />}
        rightTitle="What the grammar called it"
        rightMeta="outermost scope first"
        rightBody={<Readout at={active} />}
        caption="Point at or tap any token, or pick one above. A transformer can read the same tokens and scope paths."
      />
    </MonoWide>
  );
}
