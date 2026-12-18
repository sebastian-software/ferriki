# Markdown highlighting

The `markdown`, `md`, `ffm`, and `ferromark` names select one grammar. Ferriki
loads two local TextMate injections alongside VS Code's Markdown grammar.
Existing Markdown callers get the extra scopes automatically. Themes decide
which scopes look different.

```markdown
## Plans {#plans .compact lang=en}

> Keep it short.
: A reviewer, *2026* {#source}

| Plan | Cost |
| ---- | ---: |
| Team | €29  |

: Pricing *per seat* {#prices .price-list}

The price is ==per seat==.^[Includes support.]
We ++added a trial++.
```

The [scope tests](../node/scripts/check-ferriki-markdown.mjs) cover these
examples and the following constructs.

| Syntax | Example | Scope |
| --- | --- | --- |
| Marks and insertions | `==marked==`, `++new++` | `markup.highlight`, `markup.inserted` |
| Inline notes and footnotes | `^[note]`, `[^1]`, `[^1]: body` | `meta.footnote` |
| Spans and attributes | `[Oui]{lang=fr}`, `[Docs](guide){.external}`, `![Alt](img){.diagram}` | `meta.span`, `meta.attributes` |
| Captions and quote attributions | `: A *caption*` | `markup.caption` |
| Scripts | `H~2~O`, `x^2^` | `markup.subscript`, `markup.superscript` |
| Math | `$E = mc^2$`, a block between `$$` lines | `markup.math` |
| Callouts and tasks | `> [!NOTE]`, `- [x] done`, `- [ ] open` | `keyword.control.callout`, `markup.task` |
| Quotes and comments | `<<Bonjour>>`, `// omitted` | `markup.quote.guillemet`, `comment.line` |
| Bare URLs | `https://ferromark.dev` | `markup.underline.link.autolink` |
| Frontmatter | `---` around `title: Hello`, `+++` around `title = "Hello"` | `meta.embedded.block.frontmatter` |

## Boundaries

- Single and double tildes mark strikethrough. Ferriki treats a numeric
  single-tilde span between letters as a subscript. A line starting with
  `//cdn.example.org/path` stays visible as ordinary text.
- Inline extensions match on one line. The grammar uses the same scope
  for a colon followed by whitespace and text at the start of a line,
  whether it follows a quote, a table, an image, or a definition term.
  It cannot check which block owns that line.
- Frontmatter starts on the first line. Ferriki looks for a metadata-like
  line after the opening delimiter so a horizontal rule followed by a blank
  line leaves the next heading intact. Once a block starts, it runs until
  its closing delimiter or the end of the document.
- Markdown alone highlights frontmatter delimiters and simple keys. Load
  `yaml` or `toml` alongside `markdown` for language-specific value scopes.
  As with fenced code, those grammars stay optional.
