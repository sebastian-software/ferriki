import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { test } from "node:test";
import { downloadSigned } from "../ferriki/assets/app-tracking/index.mjs";
import { createAssetDownloader } from "../ferriki/src/asset-download.mjs";

import { protectedDownload, protectedSelected } from "../ferriki/src/protected-assets.mjs";
const body = Buffer.from("release pinned bytes");
const digest = createHash("sha256").update(body).digest("hex");
const path = "/themes/nord/DVzhgQds";
const token = "b".repeat(64);
const asset = {
  path: "themes/nord.fktheme",
  url: `https://assets.ferriki.dev${path}`,
  digest,
  size: body.length,
};

test("only the issuer receives the build token and the SDK verifies signed transfers", async (t) => {
  const calls = [];
  let grant;
  const server = createServer(async (req, res) => {
    calls.push(req.url);
    if (req.url === "/v1/downloads") {
      assert.equal(req.headers.authorization, `Bearer ${token}`);
      let data = "";
      for await (const chunk of req) data += chunk;
      assert.deepEqual(JSON.parse(data), { path, sha256: digest });
      res.end(JSON.stringify(grant));
    } else {
      assert.equal(req.headers.authorization, undefined);
      res.end(body);
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const origin = `http://127.0.0.1:${server.address().port}`;
  const signed = `${origin}${path}?token=HS256-${"x".repeat(43)}&expires=1234`;
  grant = { url: signed, bytes: body.length, sha256: digest };
  const download = (resource, bearer, options) => {
    assert.equal(resource.issuerUrl, "https://downloads.ferriki.dev/v1/downloads");
    assert.equal(resource.cdnOrigin, "https://protected-assets.ferriki.dev");
    return downloadSigned(
      { ...resource, issuerUrl: `${origin}/v1/downloads`, cdnOrigin: origin },
      bearer,
      options,
    );
  };
  const run = () =>
    protectedDownload(asset, undefined, { FERRIKI_DOWNLOAD_TOKEN: token }, download);
  const artifact = await run();
  try {
    assert.deepEqual(await readFile(artifact.path), body);
  } finally {
    await artifact.close();
  }
  assert.deepEqual(calls, ["/v1/downloads", signed.slice(origin.length)]);
  for (const invalid of [
    { url: signed.replace(origin, "https://evil.test") },
    { url: signed.replace(path, "/other") },
    { url: `${signed}&extra=1` },
    { url: `${signed}&token=again` },
    { url: `${signed}#x` },
    { bytes: 1 },
    { sha256: "a".repeat(64) },
  ]) {
    calls.length = 0;
    grant = { url: signed, bytes: body.length, sha256: digest, ...invalid };
    await assert.rejects(run(), { message: "Protected asset download failed." });
    assert.deepEqual(calls, ["/v1/downloads"]);
  }
});

test("protected cache misses fail closed before contacting a mirror", async (t) => {
  assert.equal(protectedSelected({ FERRIKI_DOWNLOAD_TOKEN: "secret" }), false);
  assert.equal(protectedSelected({ FERRIKI_ASSETS_PROTECTED: "1" }), true);
  assert.throws(() => protectedSelected({ FERRIKI_ASSETS_PROTECTED: "maybe" }));
  const dir = await mkdtemp(join(tmpdir(), "ferriki-protected-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const previous = { ...process.env };
  t.after(() => {
    process.env = previous;
  });
  process.env.FERRIKI_ASSETS_PROTECTED = "1";
  process.env.FERRIKI_DOWNLOAD_TOKEN = "invalid";
  const native = { planAssets: async () => [asset], assetCacheDir: () => dir };
  await assert.rejects(createAssetDownloader(native)([], []), /Protected asset download failed/);
  const mirror = {
    ...native,
    planAssets: async () => [{ ...asset, url: `https://mirror.test${path}` }],
  };
  await assert.rejects(createAssetDownloader(mirror)([], []), /default CDN/);
  delete process.env.FERRIKI_DOWNLOAD_TOKEN;
  await createAssetDownloader({ planAssets: async () => [] })([], []);
  await assert.rejects(createAssetDownloader(native)([], []), /FERRIKI_DOWNLOAD_TOKEN/);
});
