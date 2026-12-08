import { access, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { WRAPPER_RUNTIME, WRAPPER_TYPES } from "./wrapper-contents.mjs";

const pkgDir = dirname(dirname(fileURLToPath(import.meta.url)));
const required = [
  join(pkgDir, "index.mjs"),
  join(pkgDir, "native.mjs"),
  join(pkgDir, "macro.mjs"),
  join(pkgDir, "macro.d.mts"),
  join(pkgDir, "react-macro.mjs"),
  join(pkgDir, "react-macro.d.mts"),
  join(pkgDir, "reporting.mjs"),
  join(pkgDir, "reporting.d.mts"),
  join(pkgDir, "web-component.mjs"),
  join(pkgDir, "web-component.d.mts"),
  join(pkgDir, "web-component-server.mjs"),
  join(pkgDir, "web-component-server.d.mts"),
  join(pkgDir, "src", "api.mts"),
  join(pkgDir, "src", "api.d.mts"),
  join(pkgDir, "src", "index.mjs"),
  join(pkgDir, "src", "asset-download.mjs"),
  join(pkgDir, "src", "protected-assets.mjs"),
  join(pkgDir, "src", "reporting-hooks.mjs"),
];

for (const file of required) await access(file);

const [runtime, types] = await Promise.all([
  readFile(join(pkgDir, "index.mjs"), "utf8"),
  readFile(join(pkgDir, "index.d.mts"), "utf8"),
]);

if (runtime !== WRAPPER_RUNTIME || types !== WRAPPER_TYPES) {
  throw new Error(
    "Generated Ferriki wrapper files are stale; run `pnpm run build` and commit the result.",
  );
}
