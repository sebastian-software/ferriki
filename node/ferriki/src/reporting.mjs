import { readFileSync } from "node:fs";
import process from "node:process";

const sessions = new WeakMap();
const purpose =
  "Help prioritize Ferriki languages by reporting verified transfers, languages highlighted and dependency grammars loaded.";

export async function createReporting({ offline = false, ciStateDir } = {}) {
  const { hostedReportingClient, hostedCiReportingClient } =
    await import("../assets/app-tracking/index.mjs");
  const options = {
    tool: "ferriki",
    version: JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version,
    interaction: "terminal",
    offline: offline || /^(?:0|false)$/i.test(process.env.FERRIKI_ASSETS_REMOTE?.trim() ?? ""),
  };
  const client =
    ciStateDir === undefined
      ? hostedReportingClient(options)
      : await hostedCiReportingClient({ ...options, stateRoot: ciStateDir });
  return reportingSession(client, options.offline);
}

// Serialize local writes so settings actions and previews see completed work.
// No observation or background handoff can reject a highlighting operation.
export function reportingSession(client, offline) {
  let pending = Promise.resolve();
  const afterWrites = (action) => {
    const result = pending.then(action);
    pending = result.catch(() => {});
    return result;
  };
  const pendingLanguages = new Set();
  const controls = {
    requestPermission: () => afterWrites(() => client.requestHostedOptInInSettings(purpose)),
    enableCiAfterConsent: () =>
      afterWrites(() => client.enableCiReporting({ consent: "informed" })),
    status: () => afterWrites(() => client.status()),
    preview: () => afterWrites(() => client.preview()),
    setDisabled: (disabled) => afterWrites(() => client.setDisabled(disabled)),
    withdraw: () => afterWrites(() => client.setOptIn(false)),
    delete: () => afterWrites(() => client.delete()),
    flushInBackground: () => afterWrites(() => client.flushInBackground()),
  };
  sessions.set(controls, {
    offline,
    transfer(path) {
      const kind = path.startsWith("themes/")
        ? "theme"
        : path.endsWith(".fkbc")
          ? "bytecode"
          : "grammar";
      afterWrites(() => client.record("resource.download", { kind }));
    },
    language(id, source) {
      // Bound the queue during synchronous rendering bursts, even without
      // consent. The SDK alone decides whether a key has been counted.
      const key = `${source}/${id}`;
      if (pendingLanguages.has(key)) return;
      pendingLanguages.add(key);
      afterWrites(async () => {
        try {
          const language = client.categoryOrOther("language.use", "language", id);
          if (language) await client.recordOnce("language.use", { language, source });
        } finally {
          pendingLanguages.delete(key);
        }
      });
    },
  });
  return controls;
}

export function observations(controls, remote) {
  const session = sessions.get(controls);
  return remote === false && !session?.offline ? undefined : session;
}
