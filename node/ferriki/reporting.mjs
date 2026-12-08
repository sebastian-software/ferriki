import { readFileSync } from "node:fs";
import process from "node:process";
import {
  Client,
  defaultReportingStateRoot,
  policyFromEnvironment,
  TrackingError,
  validateCiStateRoot,
} from "@sebastian-software/app-tracking";
import { reportingHooks } from "./src/reporting-hooks.mjs";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

export const DEFAULT_ORIGIN = "https://sebastian-app-tracking.b-cdn.net";
const reason = [
  "Help prioritize Ferriki languages and asset support.",
  "Reporting details: https://app-tracking.sebastian-software.com/",
  "Privacy: https://sebastian-software.com/privacy#tool-usage-reports",
].join("\n");
const categories = new Set([
  "rust",
  "javascript",
  "typescript",
  "tsx",
  "json",
  "html",
  "css",
  "python",
  "go",
  "java",
  "c",
  "cpp",
  "bash",
  "yaml",
  "toml",
  "markdown",
]);
const resourceKinds = new Map([
  ["fkgram", "grammar"],
  ["fkbc", "bytecode"],
  ["fktheme", "theme"],
]);
const ciToken = Symbol("validated CI state");

export class UsageReporter {
  #client;
  #seen = new Set();

  constructor(options, token) {
    const remote = process.env.FERRIKI_ASSETS_REMOTE?.trim().toLowerCase();
    this.#client = new Client({
      origin: options.origin ?? DEFAULT_ORIGIN,
      stateRoot: options.stateRoot,
      tool: "ferriki",
      version,
      interaction: options.terminal ? "terminal" : "never",
      policy: {
        offline: options.offline === true || remote === "0" || remote === "false",
        isolatedCiState: token === ciToken,
      },
    });
    reportingHooks.set(this, {
      language: (id, source) => this.#recordLanguage(id, source),
      download: (path) => this.#recordDownload(path),
    });
  }

  static async forCi(options) {
    const policy = policyFromEnvironment();
    if (!policy.ci || policy.ciRevision !== "telemetry-v1")
      throw new TrackingError("Configuration");
    const stateRoot = await validateCiStateRoot(
      options.stateRoot,
      defaultReportingStateRoot("ferriki"),
    );
    return new UsageReporter({ ...options, stateRoot, terminal: false }, ciToken);
  }

  async enableCiReporting(choice) {
    await this.#client.enableCiReporting(choice);
    this.#seen.clear();
  }

  async requestOptIn() {
    const outcome = await this.#client.requestOptInInSettings(reason);
    if (outcome !== "unavailable") this.#seen.clear();
    return outcome;
  }

  status() {
    return this.#client.status();
  }

  preview() {
    return this.#client.preview();
  }

  async withdraw() {
    await this.#client.setOptIn(false);
    this.#seen.clear();
  }

  async disable() {
    await this.#client.setDisabled(true);
    this.#seen.clear();
  }

  async delete() {
    await this.#client.delete();
    this.#seen.clear();
  }

  flushInBackground() {
    return this.#client.flushInBackground();
  }

  #recordLanguage(id, source) {
    if (id === "shellscript") id = "bash";
    const language = categories.has(id) ? id : "other";
    const key = `${source}:${language}`;
    if (this.#seen.has(key)) return;
    this.#seen.add(key);
    void this.#client.record("language.use", { language, source }).catch(() => {
      this.#seen.delete(key);
    });
  }

  #recordDownload(path) {
    const kind = resourceKinds.get(path.slice(path.lastIndexOf(".") + 1));
    if (kind) void this.#client.record("resource.download", { kind }).catch(() => {});
  }
}
