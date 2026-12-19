import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { test } from "node:test";
import { Client, hostedReportingClient } from "../ferriki/assets/app-tracking/index.mjs";
import { createHighlighter, createReporting } from "../ferriki/index.mjs";
import { createAssetDownloader } from "../ferriki/src/asset-download.mjs";
import { observations, reportingSession } from "../ferriki/src/reporting.mjs";
import { assetMirror } from "./fixtures/asset-mirror.mjs";

import "./test-asset-env.mjs";

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "ferriki-tracking-"));
  const previous = { ...process.env };
  t.after(async () => {
    process.env = previous;
    await rm(root, { force: true, recursive: true });
  });
  for (const key of [
    "CI",
    "CONTINUOUS_INTEGRATION",
    "GITHUB_ACTIONS",
    "GITLAB_CI",
    "BUILDKITE",
    "CIRCLECI",
    "JENKINS_URL",
    "TF_BUILD",
    "APP_TRACKING_CI",
    "APP_TRACKING_TELEMETRY",
    "DO_NOT_TRACK",
  ])
    delete process.env[key];
  process.env.APP_TRACKING_STATE_DIR = root;
  process.env.FERRIKI_ASSETS_REMOTE = "0";
  const sdk = hostedReportingClient({ tool: "ferriki", version: "1.0.0", offline: true });
  return { root, sdk, reporting: await createReporting() };
}

test("no state before consent, then dependency loads and successful cache use count separately", async (t) => {
  const { root, sdk, reporting } = await fixture(t);
  const options = { langs: ["vue"], themes: ["nord"], reporting };
  const before = await createHighlighter(options);
  const render = { lang: "ts", theme: "nord" };
  const html = before.codeToHtml("const x = 1", render);
  assert.deepEqual((await reporting.preview()).open, []);
  assert.deepEqual(await readdir(root), []);
  await reporting.withdraw();
  assert.equal(before.codeToHtml("const x = 1", render), html);
  assert.deepEqual((await reporting.preview()).open, []);
  before.dispose();

  await sdk.setOptIn(true);
  const highlighter = await createHighlighter(options);
  t.after(() => highlighter.dispose());
  const deps = (await reporting.preview()).open;
  assert.ok(deps.length > 0);
  assert.ok(
    deps.every((row) => row.metric === "language.use" && row.dimensions.source === "dependency"),
  );
  assert.throws(() => highlighter.codeToHtml("x", { lang: "ts", theme: "unknown" }));
  assert.deepEqual((await reporting.preview()).open, deps);
  assert.equal(highlighter.codeToHtml("const x = 1", render), html);
  highlighter.codeToHtmlWithCss("x", { lang: "typescript", theme: "nord" });
  const explicit = (await reporting.preview()).open.filter(
    (row) => row.dimensions.source === "explicit",
  );
  assert.equal(explicit.length, 1);
  assert.equal(explicit[0].dimensions.language, "typescript");
  assert.equal(explicit[0].count, 1);
  assert.equal(await reporting.flushInBackground(), false);
  await reporting.withdraw();
  assert.deepEqual((await reporting.preview()).open, []);
  await reporting.setDisabled(true);
  assert.equal((await reporting.status()).disabled, true);
});

test("lazy resolution reports only the root as explicit and newly loaded grammars as dependencies", async (t) => {
  const { sdk, reporting } = await fixture(t);
  await sdk.setOptIn(true);
  const highlighter = await createHighlighter({ reporting });
  t.after(() => highlighter.dispose());
  highlighter.codeToHtml("x", { lang: "vue", theme: "nord" });
  const { open } = await reporting.preview();
  assert.ok(open.some((row) => row.dimensions.source === "dependency"));
  const direct = open.filter((row) => row.dimensions.source === "explicit");
  assert.equal(direct.length, 1);
  assert.equal(direct[0].dimensions.language, "other");
});

test("CI needs its own revision, private directory and grant, and DNT overrides consent", async (t) => {
  const { sdk } = await fixture(t);
  await sdk.setOptIn(true);
  process.env.DO_NOT_TRACK = "1";
  assert.equal((await (await createReporting()).status()).collectOptIn, false);
  delete process.env.DO_NOT_TRACK;
  process.env.CI = "true";
  assert.equal((await (await createReporting()).status()).collectOptIn, false);
  const ciStateDir = await mkdtemp(join(tmpdir(), "ferriki-ci-"));
  t.after(() => rm(ciStateDir, { recursive: true, force: true }));
  await assert.rejects(createReporting({ ciStateDir }));
  process.env.APP_TRACKING_CI = "telemetry-v1";
  const ci = await createReporting({ ciStateDir });
  assert.equal((await ci.status()).collectOptIn, false);
  await ci.enableCiAfterConsent();
  assert.equal((await ci.status()).collectOptIn, true);
  await ci.delete();
  assert.equal((await ci.status()).collectOptIn, false);
  assert.equal(await ci.flushInBackground(), false);
});

test("shared retry records one verified transfer, digest errors and cache hits record none", async (t) => {
  const { root, sdk, reporting } = await fixture(t);
  await sdk.setOptIn(true);
  const digest = createHash("sha256").update("ok").digest("hex");
  let attempts = 0;
  const mirror = await assetMirror(t, (request, response) => {
    assert.equal(request.url, "/test");
    assert.match(request.headers["user-agent"], /^ferriki\/.* \(node\)$/);
    assert.equal(request.headers.authorization, undefined);
    assert.equal(request.headers.cookie, undefined);
    attempts++;
    if (attempts === 1) response.end("no");
    else if (attempts === 2) response.writeHead(503).end();
    else response.end("ok");
  });
  let plan = [{ url: `${mirror}/test`, path: "languages/test.fkgram", digest, size: 2 }];
  const download = createAssetDownloader(
    { planAssets: async () => plan, assetCacheDir: () => join(root, "assets") },
    undefined,
    observations(reporting, true),
  );
  await assert.rejects(download([], []), /SHA-256/);
  assert.deepEqual((await reporting.preview()).open, []);
  await Promise.all([download([], []), download([], [])]);
  plan = [];
  await download([], []);
  assert.equal(attempts, 3);
  const { open } = await reporting.preview();
  assert.equal(open.length, 1);
  assert.equal(open[0].metric, "resource.download");
  assert.deepEqual(open[0].dimensions, { kind: "grammar" });
  assert.equal(open[0].count, 1);
});

test("failed reporting does not affect output", async () => {
  const reporting = reportingSession(
    {
      categoryOrOther: () => "rust",
      recordOnce: async () => {
        throw new Error("unavailable");
      },
      preview: async () => ({ open: [], batches: [] }),
    },
    true,
  );
  const highlighter = await createHighlighter({ langs: ["rust"], themes: ["nord"], reporting });
  assert.match(highlighter.codeToHtml("fn", { lang: "rust", theme: "nord" }), /fn/);
  await reporting.preview();
  highlighter.dispose();
});

test(
  "the packaged worker submits separate rows and waits for authenticated deletion",
  { timeout: 15000 },
  async (t) => {
    const { root } = await fixture(t);
    const { setTimeout: delay } = await import("node:timers/promises");
    let batch;
    let authorization;
    let deleted = false;
    const submitted = Promise.withResolvers();
    const removed = Promise.withResolvers();
    const origin = await assetMirror(t, async (req, res) => {
      res.setHeader("cache-control", "no-store");
      if (req.method === "DELETE") {
        assert.ok(authorization && req.headers.authorization === authorization);
        deleted = true;
        res.writeHead(204).end(removed.resolve);
        return;
      }
      assert.equal(req.url, "/v1/event-batches");
      authorization = req.headers.authorization;
      assert.match(authorization, /^Bearer [a-f0-9]{64}$/);
      let raw = "";
      for await (const chunk of req) raw += chunk;
      batch = JSON.parse(raw);
      res.setHeader("content-type", "application/json");
      res.end(
        JSON.stringify({
          batch_id: batch.batch_id,
          payload_sha256: createHash("sha256").update(raw).digest("hex"),
        }),
        submitted.resolve,
      );
    });
    const client = new Client({
      origin,
      stateRoot: join(root, "synthetic"),
      tool: "ferriki",
      version: "1.0.0",
      projectContext: () => ({ origin: null }),
    });
    const session = reportingSession(client, false);
    async function waitForAcknowledgement(field) {
      for (let i = 0; i < 200; i++) {
        await delay(25);
        try {
          if (!(await session.status())[field]) return;
        } catch (error) {
          if (error.code !== "Busy") throw error;
        }
      }
      assert.fail(`Worker did not clear ${field}`);
    }
    await client.setOptIn(true);
    const observer = observations(session, true);
    observer.transfer("themes/nord.fktheme");
    observer.language("rust", "explicit");
    observer.language("rust", "dependency");
    assert.equal(await session.flushInBackground(), true);
    // Do not compete for the state lock while the detached worker starts.
    await submitted.promise;
    await waitForAcknowledgement("queuedBatches");
    assert.equal((await session.status()).queuedBatches, 0);
    assert.equal(batch.tool_id, "ferriki");
    assert.deepEqual(batch.rows.map((row) => row.dimensions.kind ?? row.dimensions.source).sort(), [
      "dependency",
      "explicit",
      "theme",
    ]);
    await session.delete();
    assert.equal((await session.status()).deletionPending, true);
    assert.equal(await session.flushInBackground(), true);
    await removed.promise;
    await waitForAcknowledgement("deletionPending");
    assert.equal(deleted, true);
    assert.equal((await session.status()).deletionPending, false);
  },
);
