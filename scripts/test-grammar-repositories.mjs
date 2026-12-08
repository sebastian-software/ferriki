import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";
import process from "node:process";
import { archiveSourceUrl, configuredArchive } from "./grammar-archive.mjs";
import { verifyUpstreamBlobs } from "./write-grammar-notices.mjs";
import {
  createGitHubReader,
  digest,
  discoverRepository,
  grammarChanges,
  parseSubmodules,
  rawUrl,
  resolveRepositorySnapshots,
  selectCandidate,
} from "./grammar-repositories.mjs";

const first = "a".repeat(40);
const second = "b".repeat(40);
const child = "c".repeat(40);
const treeEndpoint = `repos/example/demo/git/trees/${child}?recursive=1`;
const savedToken = process.env.GH_TOKEN;
process.env.GH_TOKEN = "fixture-actions-token";
try {
  let requests = 0;
  const publicReader = createGitHubReader({
    async fetchImpl(url, options) {
      requests++;
      assert.equal(url, `https://api.github.com/${treeEndpoint}`);
      assert.equal(new Headers(options.headers).has("authorization"), false);
      return Response.json({ tree: [] });
    },
  });
  assert.deepEqual(await publicReader.api(treeEndpoint, { publicApi: true }), { tree: [] });
  assert.deepEqual(await publicReader.api(treeEndpoint, { publicApi: true }), { tree: [] });
  assert.equal(requests, 1, "cache immutable tree calls in the public API budget");

  let deniedRequests = 0;
  const authenticatedReader = createGitHubReader({
    async fetchImpl(url, options) {
      deniedRequests++;
      assert.equal(url, `https://api.github.com/${treeEndpoint}`);
      assert.equal(
        new Headers(options.headers).get("authorization"),
        "Bearer fixture-actions-token",
      );
      return Response.json(
        { message: "The organization has an IP allow list enabled." },
        {
          status: 403,
          headers: { "x-ratelimit-remaining": "997", "x-github-request-id": "ABCD:1234" },
        },
      );
    },
  });
  await assert.rejects(
    authenticatedReader.api(treeEndpoint),
    /HTTP 403 \(The organization has an IP allow list enabled\., x-github-request-id=ABCD:1234, x-ratelimit-remaining=997\)/,
  );
  assert.equal(deniedRequests, 1, "a denied request is never replayed with different credentials");
} finally {
  if (savedToken === undefined) delete process.env.GH_TOKEN;
  else process.env.GH_TOKEN = savedToken;
}
const calls = [];
const publicCalls = [];
const apiValues = {
  "repos/example/editor/commits/HEAD": { sha: first },
  [`repos/example/editor/git/trees/${first}?recursive=1`]: {
    tree: [{ type: "blob", path: "extensions/demo/package.json" }],
  },
  "repos/example/collection/commits/HEAD": { sha: second },
  [`repos/example/collection/git/trees/${second}?recursive=1`]: {
    tree: [{ type: "commit", path: "vendor/grammars/demo", sha: child }],
  },
  [`repos/example/demo/git/trees/${child}?recursive=1`]: {
    tree: [
      { type: "blob", path: "grammars/demo.cson" },
      { type: "blob", path: "grammars/tree-sitter.cson" },
      { type: "blob", path: "tests/fixture.json" },
    ],
  },
};
const files = {
  [`example/editor@${first}/extensions/demo/package.json`]: JSON.stringify({
    scripts: { postinstall: 'throw new Error("never execute")' },
    contributes: {
      grammars: [
        { language: "demo", scopeName: "source.demo", path: "./syntaxes/demo.tmLanguage.json" },
        { language: "demo-alt", scopeName: "source.demo", path: "./syntaxes/demo.tmLanguage.json" },
      ],
    },
  }),
  [`example/collection@${second}/.gitmodules`]:
    '[submodule "demo"]\n path = vendor/grammars/demo\n url = https://github.com/example/demo.git\n',
  [`example/demo@${child}/grammars/demo.cson`]: "scopeName: 'source.special'\npatterns: []",
  [`example/demo@${child}/grammars/tree-sitter.cson`]:
    "scopeName: 'source.unsupported'\ntype: 'tree-sitter'",
};
const reader = {
  async api(endpoint, { publicApi } = {}) {
    calls.push(endpoint);
    if (publicApi) publicCalls.push(endpoint);
    assert(Object.hasOwn(apiValues, endpoint), endpoint);
    return apiValues[endpoint];
  },
  async read(repository, commit, file) {
    const key = `${repository}@${commit}/${file}`;
    assert(Object.hasOwn(files, key), key);
    return Buffer.from(files[key]);
  },
};
const editor = {
  id: "editor",
  repository: "example/editor",
  ref: "HEAD",
  adapter: "vscode",
  license: { id: "MIT", path: "LICENSE" },
};
const collection = {
  id: "collection",
  repository: "example/collection",
  ref: "HEAD",
  adapter: "linguist",
  modules: ["vendor/grammars/demo"],
  public_api_modules: ["vendor/grammars/demo"],
  paths: { "vendor/grammars/demo": ["grammars/"] },
  module_licenses: { "vendor/grammars/demo": { id: "MIT", path: "LICENSE" } },
};
const config = { repositories: [editor, collection] };
const snapshots = await resolveRepositorySnapshots(config, reader);
assert.equal(snapshots.editor.commit, first);
assert.equal(snapshots.collection.modules["vendor/grammars/demo"].commit, child);
assert.equal(calls.filter((call) => call.includes("/commits/")).length, 2);
calls.length = 0;
assert.deepEqual(await resolveRepositorySnapshots(config, reader, snapshots), snapshots);
assert(
  !calls.some((call) => call.includes("/commits/")),
  "locked replay never resolves a moving ref",
);
const candidates = await discoverRepository(editor, snapshots.editor, reader);
assert.equal(candidates.length, 1, "one file shared by two editor IDs is not ambiguous");
assert.equal(candidates[0].path, "extensions/demo/syntaxes/demo.tmLanguage.json");
const special = await discoverRepository(collection, snapshots.collection, reader);
assert.deepEqual(publicCalls, [treeEndpoint], "only the configured module uses anonymous reads");
assert.equal(special.length, 1, "Tree-sitter descriptors are not TextMate grammars");
assert.equal(special[0].scope, "source.special");
assert.equal(
  selectCandidate(special, { module: "vendor/grammars/demo", scope: "source.special" }).commit,
  child,
);
assert.throws(
  () => selectCandidate(special, { module: "vendor/grammars/demo", scope: "source.missing" }),
  /found 0/,
);
assert.throws(() => rawUrl("example/demo", child, "../outside"), /Unsafe/);
assert.equal(
  parseSubmodules(files[`example/collection@${second}/.gitmodules`]).get("vendor/grammars/demo"),
  "example/demo",
);
const wrongLock = structuredClone(snapshots);
wrongLock.collection.modules["vendor/grammars/demo"].commit = first;
await assert.rejects(resolveRepositorySnapshots(config, reader, wrongLock), /lock drift/);
await assert.rejects(
  resolveRepositorySnapshots({ repositories: [{ ...editor, ref: "release" }] }, reader, snapshots),
  /configuration drift/,
);
calls.length = 0;
await assert.rejects(
  resolveRepositorySnapshots(
    { repositories: [...config.repositories, { ...editor, id: "added" }] },
    reader,
    snapshots,
  ),
  /configuration drift/,
);
assert.equal(calls.length, 0, "locked replay rejects a new source before resolving any moving ref");
calls.length = 0;
const reduced = await resolveRepositorySnapshots(
  { repositories: [editor, { ...collection, modules: [] }] },
  reader,
  snapshots,
  { allowModuleChanges: true },
);
assert.deepEqual(reduced.collection.modules, {});
assert.equal(reduced.collection.commit, second);
assert(!calls.some((call) => call.includes("/commits/")), "candidate mode keeps repository pins");
await assert.rejects(
  resolveRepositorySnapshots(
    { repositories: [editor, { ...collection, modules: [] }] },
    reader,
    snapshots,
  ),
  /configuration drift/,
);
const unchanged = {
  id: "demo",
  sha256: "normalized",
  upstream_sha256: "raw",
  upstream_commit: first,
  repository_id: "editor",
  upstream_path: "grammar.json",
  license: "MIT",
};
assert.deepEqual(
  grammarChanges([unchanged], [{ ...unchanged, upstream_commit: second }]),
  [],
  "unrelated branch movement creates no payload update",
);
assert.equal(
  grammarChanges([unchanged], [{ ...unchanged, license: "BSD-3-Clause" }]).length,
  1,
  "license changes remain reviewable",
);
assert.equal(
  grammarChanges([unchanged], [{ ...unchanged, upstream_path: "renamed.json" }]).length,
  1,
  "source relocation updates provenance",
);
assert.equal(
  grammarChanges([unchanged], [])[0].removed,
  true,
  "removing the only selected language still creates an update",
);
apiValues[`repos/example/editor/git/trees/${first}?recursive=1`].truncated = true;
await assert.rejects(discoverRepository(editor, snapshots.editor, reader), /Truncated/);
const vsix = await readFile(new URL("./fixtures/open-vsx.vsix", import.meta.url));
const archived = {
  id: "archive",
  repository: "example/grammars",
  ref: first,
  adapter: "open-vsx",
  paths: ["syntaxes/demo.json", "syntaxes/demo-injection.json"],
  license: { id: "MIT", path: "LICENSE" },
  archive: {
    extension: "example/grammars",
    version: "1.2.3",
    sha256: digest(vsix),
    license_path: "LICENSE.txt",
  },
};
const licenseUrl = rawUrl(archived.repository, first, archived.license.path);
const archiveUrl =
  "https://openvsx.eclipsecontent.org/example/grammars/1.2.3/example.grammars-1.2.3.vsix";
const requests = [];
const fetchImpl = async (url, options) => {
  requests.push(url);
  if (url === licenseUrl) return new Response("Fixture license\n");
  assert.equal(url, archiveUrl);
  assert.equal(options.redirect, "error");
  assert.equal(new Headers(options.headers).has("authorization"), false);
  return new Response(vsix);
};
const archiveReader = createGitHubReader({ fetchImpl });
const archiveConfig = { repositories: [archived] };
const archivePins = {
  archive: {
    repository: archived.repository,
    ref: first,
    commit: first,
    archive: archived.archive,
  },
};
const archiveSnapshots = await resolveRepositorySnapshots(
  archiveConfig,
  archiveReader,
  archivePins,
);
const archivePin = archiveSnapshots.archive;
assert.deepEqual(archivePin, archivePins.archive);
assert.throws(() => configuredArchive({ ...archived, ref: "HEAD" }), /immutable Git commit/);
await assert.rejects(
  resolveRepositorySnapshots(archiveConfig, archiveReader, {
    archive: { ...archivePin, archive: { ...archivePin.archive, sha256: "b".repeat(64) } },
  }),
  /archive pin drift/,
);
const archiveCandidates = await discoverRepository(archived, archivePin, archiveReader);
assert.deepEqual(
  archiveCandidates.map((entry) => entry.scope),
  ["source.demo", "demo.injection"],
);
assert.deepEqual(requests, [archiveUrl], "the two grammar members share one archive download");
await assert.rejects(
  archiveReader.readArchive(archivePin, "syntaxes/missing.json"),
  /Missing VSIX member/,
);
await assert.rejects(
  archiveReader.readArchive(
    { ...archivePin, archive: { ...archivePin.archive, sha256: "b".repeat(64) } },
    archived.paths[0],
  ),
  /VSIX archive digest mismatch/,
);

const licenseFile = `assets/grammars/licenses/${digest("Fixture license\n")}.txt`;
const archiveSources = {
  repositories: archiveSnapshots,
  languages: await Promise.all(
    archiveCandidates.map(async (entry, index) => ({
      id: `archived-${index}`,
      repository_id: archived.id,
      upstream_path: entry.path,
      upstream_sha256: digest(await archiveReader.readArchive(archivePin, entry.path)),
      source: archiveSourceUrl(archivePin.archive, entry.path),
      license: "MIT",
      license_url: licenseUrl,
      license_file: licenseFile,
    })),
  ),
};
requests.length = 0;
await verifyUpstreamBlobs({ sources: archiveSources, fetchImpl });
assert.deepEqual(
  requests,
  [archiveUrl, licenseUrl],
  "verification downloads the archive independently",
);
const tampered = structuredClone(archiveSources);
tampered.languages[0].upstream_sha256 = "b".repeat(64);
await assert.rejects(
  verifyUpstreamBlobs({ sources: tampered, fetchImpl }),
  /Upstream source digest mismatch/,
);

console.log(
  "Repository snapshots, manifest discovery, aggregate pins, and locked archive replay verified.",
);
