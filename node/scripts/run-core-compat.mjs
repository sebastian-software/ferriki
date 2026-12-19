import { spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  coreCompatDeferredTests,
  coreCompatExcludedTests,
  coreCompatSupportedHtmlTests,
  coreCompatSupportedTests,
} from "../compat/harness/core-compat-manifest.mjs";
import "./test-asset-env.mjs";

const nodeRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const materialize = spawnSync(
  process.execPath,
  ["../scripts/materialize-assets.mjs", "--sources"],
  { cwd: nodeRoot, env: process.env, stdio: "inherit" },
);
if (materialize.status !== 0) process.exit(materialize.status ?? 1);
for (const script of [
  "../scripts/test-asset-store.mjs",
  "../scripts/test-cleanup-bootstrap.mjs",
  "../scripts/test-grammar-source.mjs",
  "../scripts/test-local-grammar.mjs",
  "../scripts/test-grammar-repositories.mjs",
  "../scripts/test-grammar-update-workflow.mjs",
  "../scripts/sync-grammars.mjs",
  "./scripts/check-ferriki-grammars.mjs",
  "./scripts/check-ferriki-frontend.mjs",
  "./scripts/check-ferriki-fcl.mjs",
  "./scripts/check-ferriki-markdown.mjs",
  "./scripts/check-mermaid-local.mjs",
  "./scripts/check-mermaid-local-catalog.mjs",
  "./scripts/check-ferriki-po.mjs",
  "./scripts/test-theme-token-alignment.mjs",
]) {
  const result = spawnSync(
    process.execPath,
    [script, ...(script.includes("sync-grammars") ? ["--check"] : [])],
    {
      cwd: nodeRoot,
      env: process.env,
      stdio: "inherit",
    },
  );
  if (result.status !== 0) process.exit(result.status || 1);
}
const securityHardeningTest = spawnSync(
  process.execPath,
  ["--test", "./scripts/test-security-hardening.mjs"],
  {
    cwd: nodeRoot,
    env: process.env,
    stdio: "inherit",
  },
);
if (securityHardeningTest.status !== 0) process.exit(securityHardeningTest.status || 1);
const vitestArgs = ["exec", "vitest"];
const testNamePattern =
  "^(?!.*should have correct offset)(should|langAlias|getSingletonHighlighter|vue-injections|injections-side-effects|bundle-(full|web))";

const catalogCheck = spawnSync(process.execPath, ["./scripts/check-ferriki-catalog.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (catalogCheck.status !== 0) process.exit(catalogCheck.status || 1);

const exportCheck = spawnSync(process.execPath, ["./scripts/check-ferriki-exports.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (exportCheck.status !== 0) process.exit(exportCheck.status || 1);

const apiContractCheck = spawnSync(process.execPath, ["./scripts/check-ferriki-api-contract.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (apiContractCheck.status !== 0) process.exit(apiContractCheck.status || 1);

const nativeBoundaryCheck = spawnSync(process.execPath, ["./scripts/check-native-boundary.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (nativeBoundaryCheck.status !== 0) process.exit(nativeBoundaryCheck.status || 1);

const nativeResultsCheck = spawnSync(process.execPath, ["./scripts/check-native-results.mjs"], {
  cwd: nodeRoot,
  env: process.env,
  stdio: "inherit",
});
if (nativeResultsCheck.status !== 0) process.exit(nativeResultsCheck.status || 1);

const releaseCheck = spawnSync(process.execPath, ["./scripts/check-release-workflow.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (releaseCheck.status !== 0) process.exit(releaseCheck.status || 1);

const docsCheck = spawnSync(process.execPath, ["./scripts/check-docs-drift.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (docsCheck.status !== 0) process.exit(docsCheck.status || 1);

const docsDriftTest = spawnSync(process.execPath, ["./scripts/test-docs-drift.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (docsDriftTest.status !== 0) process.exit(docsDriftTest.status || 1);

const docsContractCheck = spawnSync(process.execPath, ["./scripts/check-docs-contract.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (docsContractCheck.status !== 0) process.exit(docsContractCheck.status || 1);

const npmPackMetadataTest = spawnSync(
  process.execPath,
  ["--test", "./scripts/test-npm-pack-metadata.mjs"],
  {
    cwd: nodeRoot,
    env: process.env,
    stdio: "inherit",
  },
);
if (npmPackMetadataTest.status !== 0) process.exit(npmPackMetadataTest.status || 1);

const packedConsumerCheck = spawnSync(process.execPath, ["./scripts/check-packed-consumer.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (packedConsumerCheck.status !== 0) process.exit(packedConsumerCheck.status || 1);

const errorCheck = spawnSync(process.execPath, ["./scripts/check-ferriki-errors.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (errorCheck.status !== 0) process.exit(errorCheck.status || 1);

const lifecycleCleanupTest = spawnSync(
  process.execPath,
  ["--test", "./scripts/test-lifecycle-cleanup.mjs"],
  {
    cwd: nodeRoot,
    env: {
      ...process.env,
      FERRIKI_HONEST_ALIAS: "1",
    },
    stdio: "inherit",
  },
);
if (lifecycleCleanupTest.status !== 0) process.exit(lifecycleCleanupTest.status || 1);

const remoteAssetsCheck = spawnSync(
  process.execPath,
  ["./scripts/check-ferriki-remote-assets.mjs"],
  {
    cwd: nodeRoot,
    env: process.env,
    stdio: "inherit",
  },
);
if (remoteAssetsCheck.status !== 0) process.exit(remoteAssetsCheck.status || 1);

const protectedAssetsCheck = spawnSync(
  process.execPath,
  ["--test", "./scripts/test-protected-assets.mjs", "./scripts/test-reporting.mjs"],
  {
    cwd: nodeRoot,
    env: process.env,
    stdio: "inherit",
  },
);
if (protectedAssetsCheck.status !== 0) process.exit(protectedAssetsCheck.status || 1);

const assetHardeningCheck = spawnSync(
  process.execPath,
  ["--test", "./scripts/test-asset-hardening.mjs"],
  {
    cwd: nodeRoot,
    env: process.env,
    stdio: "inherit",
  },
);
if (assetHardeningCheck.status !== 0) process.exit(assetHardeningCheck.status || 1);

const createHighlighterBatchCheck = spawnSync(
  process.execPath,
  ["--test", "./scripts/test-create-highlighter-batch.mjs"],
  {
    cwd: nodeRoot,
    env: {
      ...process.env,
      FERRIKI_ASSETS_PROTECTED: "0",
    },
    stdio: "inherit",
  },
);
if (createHighlighterBatchCheck.status !== 0) process.exit(createHighlighterBatchCheck.status || 1);

const multiThemeCheck = spawnSync(process.execPath, ["./scripts/check-ferriki-multitheme.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (multiThemeCheck.status !== 0) process.exit(multiThemeCheck.status || 1);

const ansiCheck = spawnSync(process.execPath, ["./scripts/check-ferriki-ansi.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (ansiCheck.status !== 0) process.exit(ansiCheck.status || 1);

const registrationCheck = spawnSync(
  process.execPath,
  ["./scripts/check-ferriki-registrations.mjs"],
  {
    cwd: nodeRoot,
    env: {
      ...process.env,
      FERRIKI_HONEST_ALIAS: "1",
    },
    stdio: "inherit",
  },
);
if (registrationCheck.status !== 0) process.exit(registrationCheck.status || 1);

const transformerCheck = spawnSync(process.execPath, ["./scripts/check-ferriki-transformers.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (transformerCheck.status !== 0) process.exit(transformerCheck.status || 1);

const decorationCheck = spawnSync(process.execPath, ["./scripts/check-native-decorations.mjs"], {
  cwd: nodeRoot,
  env: { ...process.env, FERRIKI_HONEST_ALIAS: "1" },
  stdio: "inherit",
});
if (decorationCheck.status !== 0) process.exit(decorationCheck.status || 1);

const declarativeRenderCheck = spawnSync(
  process.execPath,
  ["./scripts/check-native-declarative-render.mjs"],
  {
    cwd: nodeRoot,
    env: { ...process.env, FERRIKI_HONEST_ALIAS: "1" },
    stdio: "inherit",
  },
);
if (declarativeRenderCheck.status !== 0) process.exit(declarativeRenderCheck.status || 1);

const classCheck = spawnSync(process.execPath, ["./scripts/check-class-highlighting.mjs"], {
  cwd: nodeRoot,
  env: { ...process.env, FERRIKI_HONEST_ALIAS: "1" },
  stdio: "inherit",
});
if (classCheck.status !== 0) process.exit(classCheck.status || 1);

const tokenStateCheck = spawnSync(process.execPath, ["./scripts/check-ferriki-token-state.mjs"], {
  cwd: nodeRoot,
  env: {
    ...process.env,
    FERRIKI_HONEST_ALIAS: "1",
  },
  stdio: "inherit",
});
if (tokenStateCheck.status !== 0) process.exit(tokenStateCheck.status || 1);

const ferromarkArdoCheck = spawnSync(
  process.execPath,
  ["./scripts/check-ferromark-ardo-contract.mjs"],
  {
    cwd: nodeRoot,
    env: {
      ...process.env,
      FERRIKI_HONEST_ALIAS: "1",
    },
    stdio: "inherit",
  },
);
if (ferromarkArdoCheck.status !== 0) process.exit(ferromarkArdoCheck.status || 1);

const platformMatrixCheck = spawnSync(
  process.execPath,
  ["./scripts/check-ferriki-platform-matrix.mjs"],
  {
    cwd: nodeRoot,
    env: {
      ...process.env,
      FERRIKI_HONEST_ALIAS: "1",
    },
    stdio: "inherit",
  },
);
if (platformMatrixCheck.status !== 0) process.exit(platformMatrixCheck.status || 1);

function run(args) {
  const result = spawnSync("pnpm", [...vitestArgs, ...args], {
    cwd: nodeRoot,
    env: {
      ...process.env,
      FERRIKI_HONEST_ALIAS: "1",
    },
    stdio: "inherit",
  });

  if (result.status !== 0) process.exit(result.status || 1);
}

run(["run", "compat/harness/honest-alias.test.ts", "--maxWorkers", "1", "--no-file-parallelism"]);

run([
  "run",
  ...coreCompatSupportedTests,
  "-t",
  testNamePattern,
  "--maxWorkers",
  "1",
  "--no-file-parallelism",
]);

for (const test of coreCompatSupportedHtmlTests)
  run(["run", test.path, "-t", test.testNamePattern, "--maxWorkers", "1", "--no-file-parallelism"]);

console.log("\nFerriki core compatibility summary");
console.log(`- supported contracts: ${coreCompatSupportedTests.length} test files (mandatory)`);
console.log(
  `- additional HTML compatibility fixtures: ${coreCompatSupportedHtmlTests.length} targeted test files (mandatory)`,
);
console.log(
  `- deferred contracts: ${coreCompatDeferredTests.length} fixtures (each linked to its owning issue)`,
);
for (const test of coreCompatDeferredTests)
  console.log(
    `  - ${test.path}${test.testName ? ` (${test.testName})` : ""}: ${test.reason} (see #${test.issue})`,
  );
console.log(`- intentionally excluded output fixtures: ${coreCompatExcludedTests.length} entries`);
for (const test of coreCompatExcludedTests)
  console.log(
    `  - ${test.path}${test.testNames ? ` (${test.testNames.join(", ")})` : ""}: ${test.reason} (see #${test.issue})`,
  );
