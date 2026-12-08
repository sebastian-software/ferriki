import { Buffer } from "node:buffer";
import { createRequire } from "node:module";
import { digest, fetchBytes } from "./asset-store.mjs";

const require = createRequire(new URL("../node/package.json", import.meta.url));
const MAX_BYTES = 8 * 1024 * 1024;
const EXTENSION_ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/i;
const VERSION = /^\d+\.\d+\.\d+$/;
const SHA256 = /^[a-f0-9]{64}$/;
const COMMIT = /^[a-f0-9]{40}$/;
const ARCHIVE_HOST = "openvsx.eclipsecontent.org";

function memberPath(file) {
  if (
    typeof file !== "string" ||
    !file.split("/").every((part) => /^[\w.-]+$/.test(part) && part !== "." && part !== "..")
  )
    throw new Error(`Invalid VSIX member path: ${file}`);
  return `extension/${file}`;
}

function archiveUrl(archive) {
  if (
    !EXTENSION_ID.test(archive?.extension ?? "") ||
    !VERSION.test(archive?.version ?? "") ||
    !SHA256.test(archive?.sha256 ?? "")
  )
    throw new Error("Invalid Open VSX archive pin");
  const [publisher, name] = archive.extension.split("/");
  return `https://${ARCHIVE_HOST}/${publisher}/${name}/${archive.version}/${publisher}.${name}-${archive.version}.vsix`;
}

export function configuredArchive(source) {
  if (source.adapter !== "open-vsx" && source.archive === undefined) return undefined;
  if (source.adapter !== "open-vsx" || !COMMIT.test(source.ref))
    throw new Error(`Open VSX sources require an immutable Git commit: ${source.id}`);
  archiveUrl(source.archive);
  memberPath(source.archive.license_path);
  const { extension, version, sha256, license_path } = source.archive;
  return { extension, version, sha256, license_path };
}

export function archiveMatches(expected, actual) {
  if (!expected || !actual) return expected === actual;
  return (
    expected.extension === actual.extension &&
    expected.version === actual.version &&
    expected.sha256 === actual.sha256 &&
    expected.license_path === actual.license_path
  );
}

export function archiveSourceUrl(archive, file) {
  return `${archiveUrl(archive)}#${memberPath(file)}`;
}

async function readMember(bytes, file) {
  const name = memberPath(file);
  const { fromBufferPromise } = require("yauzl");
  const zip = await fromBufferPromise(bytes, { strictFileNames: true });
  let result;
  try {
    for await (const entry of zip.eachEntry()) {
      if (entry.fileName !== name) continue;
      if (result) throw new Error(`Duplicate VSIX member: ${name}`);
      if (entry.uncompressedSize > MAX_BYTES) throw new Error(`VSIX member exceeds 8 MiB: ${name}`);
      const chunks = [];
      for await (const chunk of await zip.openReadStreamPromise(entry)) chunks.push(chunk);
      result = Buffer.concat(chunks);
    }
  } finally {
    zip.close();
  }
  if (!result) throw new Error(`Missing VSIX member: ${name}`);
  return result;
}

export function createArchiveReader({ fetchImpl = fetch } = {}) {
  const cache = new Map();
  return async (pin, file) => {
    const { archive, repository } = pin;
    const url = archiveUrl(archive);
    const key = `${url}\0${archive.sha256}\0${repository}`;
    if (!cache.has(key)) {
      cache.set(
        key,
        (async () => {
          const bytes = await fetchBytes(url, { limit: MAX_BYTES, fetchImpl });
          if (digest(bytes) !== archive.sha256)
            throw new Error(
              `VSIX archive digest mismatch: ${archive.extension}@${archive.version}`,
            );
          const manifest = JSON.parse((await readMember(bytes, "package.json")).toString("utf8"));
          if (
            `${manifest.publisher}/${manifest.name}` !== archive.extension ||
            manifest.version !== archive.version ||
            manifest.repository?.url?.replace(/\.git$/, "") !== `https://github.com/${repository}`
          )
            throw new Error(`VSIX manifest drift: ${archive.extension}@${archive.version}`);
          return bytes;
        })(),
      );
    }
    return readMember(await cache.get(key), file);
  };
}
