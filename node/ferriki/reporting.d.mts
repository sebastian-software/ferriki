export const DEFAULT_ORIGIN: string;

export interface ReportingOptions {
  /** An absolute private reporting state root, separate from the asset cache. */
  stateRoot: string;
  /** Reporting API origin, independent of the asset mirror. */
  origin?: string;
  /** Pause delivery and keep authorized observations local. */
  offline?: boolean;
  /** Allow the SDK dialog when the host explicitly opens reporting settings. */
  terminal?: boolean;
}

export interface ReportingStatus {
  decision: "undecided" | "granted" | "declined";
  optIn: boolean;
  collectOptIn: boolean;
  disabled: boolean;
  deletionPending: boolean;
  openDimensions: number;
  queuedBatches: number;
  dropped: number;
}

export class UsageReporter {
  /** Construct a passive, tool-scoped reporting session. */
  constructor(options: ReportingOptions);
  /** Configure a separately validated private CI session for this job. */
  static forCi(options: ReportingOptions): Promise<UsageReporter>;
  /** Call after the CI operator has been informed and agreed. */
  enableCiReporting(choice: { consent: "informed" }): Promise<void>;
  requestOptIn(): Promise<"granted" | "declined" | "unavailable">;
  status(): Promise<ReportingStatus>;
  preview(): Promise<{ open: unknown[]; batches: unknown[] }>;
  withdraw(): Promise<void>;
  disable(): Promise<void>;
  /** Request authenticated deletion. Flush and inspect status for acknowledgement. */
  delete(): Promise<void>;
  /** Schedule due uploads or pending deletion in the SDK worker. */
  flushInBackground(): Promise<boolean>;
}
