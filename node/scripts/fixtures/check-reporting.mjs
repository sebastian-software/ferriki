import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdir, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { createHighlighter } from "../../ferriki/index.mjs";
import { UsageReporter } from "../../ferriki/reporting.mjs";

export async function checkReporting({ baseUrl, tempRoot, requests, transientReplies, replaced }) {
  // The actual SDK worker sends to a local stand-in for the service. Store
  // only this fixture's payload and require the same identity on deletion.
  let uploaded;
  let authorization;
  let deleted = false;
  const server = createServer(async (request, response) => {
    response.setHeader("cache-control", "no-store");
    if (request.method === "POST" && request.url === "/v1/event-batches") {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const body = Buffer.concat(chunks);
      uploaded = JSON.parse(body);
      authorization = request.headers.authorization;
      response.writeHead(200).end(
        JSON.stringify({
          batch_id: uploaded.batch_id,
          payload_sha256: createHash("sha256").update(body).digest("hex"),
        }),
      );
      return;
    }
    if (
      request.method === "DELETE" &&
      request.url === `/v1/event-installations/${uploaded?.installation_id}` &&
      request.headers.authorization === authorization
    ) {
      deleted = true;
      uploaded = undefined;
      response.writeHead(204).end();
      return;
    }
    response.writeHead(400).end();
  });
  const listening = once(server, "listening");
  server.listen(0, "127.0.0.1");
  await listening;
  const origin = `http://127.0.0.1:${server.address().port}`;
  const stateRoot = join(tempRoot, "reporting");
  const environment = {
    CI: "1",
    APP_TRACKING_CI: "telemetry-v1",
    APP_TRACKING_TELEMETRY: undefined,
    DO_NOT_TRACK: undefined,
    FERRIKI_ASSETS_REMOTE: undefined,
  };
  const saved = new Map(Object.keys(environment).map((key) => [key, process.env[key]]));
  for (const [key, value] of Object.entries(environment)) setEnv(key, value);
  let cold;
  let warm;
  try {
    await mkdir(stateRoot, { mode: 0o700 });
    const usageReporting = await UsageReporter.forCi({ origin, stateRoot });
    const assets = { baseUrl, cacheDir: join(tempRoot, "reporting-cache"), remote: true };
    cold = await createHighlighter({ assets, usageReporting });
    assert.deepEqual(await readdir(stateRoot), []);
    await cold.loadLanguage("html");
    await cold.loadTheme("nord");
    cold.codeToHtml("<p>fixture</p>", { lang: "html", theme: "nord" });
    assert.deepEqual(await usageReporting.preview(), { open: [], batches: [] });
    assert.deepEqual(await readdir(stateRoot), []);
    assert.equal(await usageReporting.flushInBackground(), false);
    assert.equal(uploaded, undefined);

    process.env.DO_NOT_TRACK = "1";
    const vetoed = await UsageReporter.forCi({ origin, stateRoot });
    await assert.rejects(vetoed.enableCiReporting({ consent: "informed" }), {
      code: "Configuration",
    });
    assert.deepEqual(await readdir(stateRoot), []);
    delete process.env.DO_NOT_TRACK;
    await usageReporting.enableCiReporting({ consent: "informed" });
    assert.equal((await usageReporting.status()).collectOptIn, true);
    const preloaded = await createHighlighter({
      assets: { ...assets, cacheDir: join(tempRoot, "reporting-preload-cache") },
      langs: ["html"],
      themes: ["nord"],
      usageReporting,
    });
    preloaded.dispose();
    assert.deepEqual(await usageReporting.preview(), { open: [], batches: [] });

    cold.dispose();
    cold = await createHighlighter({
      assets: { ...assets, cacheDir: join(tempRoot, "reporting-cold-cache") },
      usageReporting,
    });
    const before = requests.length;
    transientReplies.set("themes/nord.fktheme", [{ status: 429, retryAfter: "0" }, "interrupt"]);
    await Promise.all([cold.loadLanguage("html"), cold.loadTheme("nord")]);
    const preview = (await usageReporting.preview()).open;
    const transfers = (rows) =>
      rows
        .filter((row) => row.metric === "resource.download")
        .reduce((sum, row) => sum + row.count, 0);
    const hasUse = (rows, language, source) =>
      rows.some(
        (row) =>
          row.metric === "language.use" &&
          row.dimensions.language === language &&
          row.dimensions.source === source &&
          row.count === 1,
      );
    assert.equal(transfers(preview), requests.length - before - 2);
    assert(hasUse(preview, "javascript", "dependency"));
    assert(!hasUse(preview, "javascript", "explicit"));
    assert(!hasUse(preview, "html", "explicit"));

    const beforeWarm = requests.length;
    warm = await createHighlighter({ assets: { ...assets, remote: false }, usageReporting });
    warm.codeToHtml("<p>fixture</p>", { lang: "html", theme: "nord" });
    warm.codeToHtml("let fixture = 1", { lang: "js", theme: "nord" });
    warm.codeToHtmlWithCss("let fixture = 2", { lang: "javascript", theme: "nord" });
    assert.equal(requests.length, beforeWarm);
    const observed = (await usageReporting.preview()).open;
    assert(hasUse(observed, "html", "explicit"));
    assert(hasUse(observed, "javascript", "explicit"));
    assert(hasUse(observed, "javascript", "dependency"));
    assert.equal(transfers(observed), transfers(preview));
    assert(observed.every((row) => !("project_id" in row)));

    replaced.set("themes/vitesse-light.fktheme", Buffer.from("corrupt"));
    try {
      await assert.rejects(cold.loadTheme("vitesse-light"), { code: "ERR_ASSET" });
    } finally {
      replaced.delete("themes/vitesse-light.fktheme");
    }
    assert.deepEqual((await usageReporting.preview()).open, observed);

    process.env.FERRIKI_ASSETS_REMOTE = "0";
    const offline = await UsageReporter.forCi({ origin, stateRoot });
    assert.equal(await offline.flushInBackground(), false);
    assert.equal(uploaded, undefined);
    delete process.env.FERRIKI_ASSETS_REMOTE;

    assert.equal(await usageReporting.flushInBackground(), true);
    await until(async () => uploaded && (await usageReporting.status()).queuedBatches === 0);
    assert.match(authorization, /^Bearer [a-f0-9]{64}$/);
    assert.equal(transfers(uploaded.rows), transfers(observed));
    assert(hasUse(uploaded.rows, "javascript", "dependency"));
    assert(hasUse(uploaded.rows, "javascript", "explicit"));

    await usageReporting.withdraw();
    assert.equal((await usageReporting.status()).collectOptIn, false);
    assert.match(warm.codeToHtml("let fixture = 3", { lang: "js", theme: "nord" }), /fixture/);
    assert.deepEqual(await usageReporting.preview(), { open: [], batches: [] });

    await usageReporting.delete();
    assert.equal((await usageReporting.status()).deletionPending, true);
    assert.equal(await usageReporting.flushInBackground(), true);
    await until(async () => deleted && !(await usageReporting.status()).deletionPending);
    assert.equal(uploaded, undefined);
  } finally {
    cold?.dispose();
    warm?.dispose();
    for (const [key, value] of saved) setEnv(key, value);
    const closed = once(server, "close");
    server.close();
    await closed;
  }
}

function setEnv(key, value) {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

async function until(check) {
  for (let attempt = 0; attempt < 300; attempt++) {
    try {
      if (await check()) return;
    } catch (error) {
      if (error.code !== "Busy") throw error;
    }
    await delay(20);
  }
  assert.fail("App Tracking fixture did not acknowledge the worker operation");
}
