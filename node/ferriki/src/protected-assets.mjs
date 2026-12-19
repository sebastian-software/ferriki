import process from "node:process";

const PUBLIC = "https://assets.ferriki.dev";
const ISSUER = "https://downloads.ferriki.dev/v1/downloads";
const PROTECTED = "https://protected-assets.ferriki.dev";
const PATH = /^\/(?:themes\/)?[a-z0-9-]+\/[A-Za-z0-9]{8}$/;

/** A protected request is selected explicitly, independent of token availability. */
export function protectedSelected(env = process.env) {
  const value = env.FERRIKI_ASSETS_PROTECTED?.trim().toLowerCase();
  if (value === undefined || value === "" || value === "0" || value === "false") return false;
  if (value === "1" || value === "true") return true;
  throw new Error("Invalid FERRIKI_ASSETS_PROTECTED setting.");
}

export async function protectedDownload(asset, signal, env = process.env, download) {
  const token = env.FERRIKI_DOWNLOAD_TOKEN;
  if (!token || /[\r\n]/.test(token))
    throw new Error("Protected asset downloads require FERRIKI_DOWNLOAD_TOKEN.");
  let source;
  try {
    source = new URL(asset.url);
  } catch {
    throw new Error("Protected assets require the default CDN.");
  }
  if (
    source.origin !== PUBLIC ||
    source.username ||
    source.password ||
    source.search ||
    source.hash ||
    !PATH.test(source.pathname)
  )
    throw new Error("Protected assets require the default CDN and a canonical asset path.");
  try {
    download ??= (await import("../assets/app-tracking/index.mjs")).downloadSigned;
    return await download(
      {
        id: "asset",
        issuerUrl: ISSUER,
        cdnOrigin: PROTECTED,
        path: source.pathname,
        sha256: asset.digest,
        bytes: asset.size,
      },
      token,
      { signal, maxBytes: asset.size },
    );
  } catch {
    throw new Error("Protected asset download failed.");
  }
}
