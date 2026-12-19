import assert from "node:assert/strict";
import { createHighlighter } from "../ferriki/index.mjs";
import { createEngine, theme } from "./tiobe-benchmark.mjs";
import "./test-asset-env.mjs";

const highlighter = await createHighlighter({ langs: ["ffm"], themes: [theme] });
// Exercise the comparator with a fence language that has transitive dependencies.
const reference = await createEngine("shiki-wasm", {
  textmate: "markdown",
  embedded: ["typescript"],
});
const options = { lang: "markdown", theme };

function tokens(code) {
  let result;
  highlighter.codeToHtml(code, {
    ...options,
    styleMode: "classes",
    transformers: [
      {
        tokens(lines) {
          result = lines.flat();
          return lines;
        },
      },
    ],
  });
  assert.equal(result.map((token) => token.content).join(""), code.replaceAll(/\r?\n/g, ""));
  return result;
}

function expectScopes(code, examples) {
  const actual = tokens(code);
  for (const [part, scope] of examples) {
    const scoped = actual.filter((token) => token.scopeNames.includes(scope));
    assert(
      scoped.some((token) => token.content.includes(part)),
      `${part} missing ${scope} in ${code}`,
    );
  }
}

// A caption and attribution both contain Markdown and can follow a blank line.
const sample = [
  "> A short quotation.",
  ": An author, *1975* {#source}",
  "",
  "| Plan | Monthly | Yearly |",
  "| :--- | ---: | ---: |",
  "| Team | On request ||",
  "",
  ": Pricing *per seat* {#prices .price-list}",
  "",
  "The price is ==per seat==.^[No HTML, no shortcodes.]",
  "This was ++added *later*++.",
].join("\n");
const cases = [
  [
    sample,
    [
      ["An author", "markup.caption.markdown"],
      ["1975", "markup.italic.markdown"],
      ["#source", "entity.other.attribute-name.id.markdown"],
      ["On request", "markup.table.markdown"],
      ["Pricing", "markup.caption.markdown"],
      ["per seat", "markup.italic.markdown"],
      [".price-list", "entity.other.attribute-name.class.markdown"],
      ["per seat", "markup.highlight.markdown"],
      ["No HTML", "meta.footnote.inline.markdown"],
      ["added", "markup.inserted.markdown"],
      ["later", "markup.italic.markdown"],
    ],
  ],
  [
    "## Intro {#intro .compact lang=en}",
    [
      ["Intro", "entity.name.section.markdown"],
      ["#intro", "entity.other.attribute-name.id.markdown"],
      [".compact", "entity.other.attribute-name.class.markdown"],
      ["lang", "entity.other.attribute-name.markdown"],
      ["en", "string.other.attribute-value.markdown"],
    ],
  ],
  [
    '[C’est la vie]{lang=fr} [Docs](guide){.external} ![Alt](img){.diagram width="800"}\n\n: Figure one',
    [
      ["C’est la vie", "meta.span.markdown"],
      ["fr", "string.other.attribute-value.markdown"],
      ["guide", "markup.underline.link.markdown"],
      [".external", "entity.other.attribute-name.class.markdown"],
      ["img", "markup.underline.link.image.markdown"],
      [".diagram", "entity.other.attribute-name.class.markdown"],
      ['"800"', "string.other.attribute-value.markdown"],
      ["Figure one", "markup.caption.markdown"],
    ],
  ],
  [
    "See [^1].\n\n[^1]: The *body*.",
    [
      ["1", "meta.footnote.reference.markdown"],
      ["The", "meta.footnote.definition.markdown"],
      ["body", "markup.italic.markdown"],
    ],
  ],
  [
    "H~2~O x^2^ ~old~ ~~deleted~~ $E = mc^2$ and $$ a + b $$\n\n$$\nx^2^\n$$\n# After",
    [
      ["~2~", "markup.subscript.markdown"],
      ["^2^", "markup.superscript.markdown"],
      ["old", "markup.strikethrough.markdown"],
      ["deleted", "markup.strikethrough.markdown"],
      ["E = mc^2", "markup.math.inline.markdown"],
      ["a + b", "markup.math.inline.markdown"],
      ["x^2^", "markup.math.block.markdown"],
      ["After", "markup.heading.markdown"],
    ],
  ],
  [
    "> [!NOTE]\n> <<Bonjour>>\n\n// omitted\n- [x] done\n- [ ] open\n\nhttps://ferromark.dev.",
    [
      ["[!NOTE]", "keyword.control.callout.markdown"],
      ["<<Bonjour>>", "markup.quote.guillemet.markdown"],
      ["omitted", "comment.line.double-slash.markdown"],
      ["[x]", "markup.task.markdown"],
      ["[ ]", "markup.task.markdown"],
      ["https://ferromark.dev", "markup.underline.link.autolink.markdown"],
    ],
  ],
  [
    "==**strong**== ++some `++` code++ ^[a *note*]",
    [
      ["strong", "markup.bold.markdown"],
      ["code", "markup.inserted.markdown"],
      ["note", "markup.italic.markdown"],
    ],
  ],
];
const yaml = "---\ntitle: Hello\n---\n# Content";
const toml = '+++\ntitle = "Hello"\n+++\n# Content';
try {
  assert.deepEqual(highlighter.getLoadedLanguages().sort(), [
    "ferromark",
    "ffm",
    "markdown",
    "markdown-ffm-block",
    "markdown-ffm-inline",
    "md",
  ]);
  for (const lang of ["md", "ffm", "ferromark"])
    assert.equal(
      highlighter.codeToHtml(sample, { lang, theme }),
      highlighter.codeToHtml(sample, options),
    );
  for (const [code, examples] of cases) {
    expectScopes(code, examples);
    assert.equal(highlighter.codeToHtml(code, options), reference.html(code), code);
  }
  expectScopes(sample.replaceAll("\n", "\r\n"), cases[0][1]);

  for (const code of [
    "C++ and C++ cost $20 or $25. A == B == C. ===text=== ++ spaced ++",
    "\\==escaped== \\++escaped++ ==open ++open ^[open",
    "`==raw==` [link](https://example.org/++raw++)",
    "```text\n==code== ++raw++ ^[note]\n// comment\n```",
    "    ==code== ++raw++",
    '<span title="==raw==">text</span>',
    "//cdn.example.org/path\nSee [!NOTE] and [x] here.\n- [x](target)",
  ]) {
    for (const token of tokens(code))
      assert(
        !token.scopeNames.some((scope) =>
          /^(?:markup\.(?:highlight|inserted|math|task)|meta\.footnote|comment\.line|keyword\.control\.callout)/.test(
            scope,
          ),
        ),
        code,
      );
  }

  for (const code of [yaml, toml]) {
    expectScopes(code, [
      ["title", "variable.other.key.frontmatter"],
      ["Hello", "meta.embedded.block.frontmatter"],
      ["Content", "markup.heading.markdown"],
    ]);
  }
  await highlighter.loadLanguage("yaml", "toml");
  expectScopes(yaml, [
    ["title", "entity.name.tag.yaml"],
    ["Content", "markup.heading.markdown"],
  ]);
  expectScopes(toml, [
    ["title", "variable.other.key.toml"],
    ["Content", "markup.heading.markdown"],
  ]);
  for (const rule of ["---", "----"])
    expectScopes(`${rule}\n\n# Heading`, [["Heading", "markup.heading.markdown"]]);
} finally {
  highlighter.dispose();
  reference.dispose();
}
console.log("Markdown aliases, Ferromark scopes and optional frontmatter embeddings verified");
