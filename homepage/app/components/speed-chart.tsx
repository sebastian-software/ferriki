import { useState } from "ardo/react";
import { ArdoLink as Link } from "ardo/runtime";
import {
  monoGhostButton,
  MonoModal,
  MonoRaceChart,
  type MonoRaceRow,
  MonoSegmented,
  MonoTableViewport,
} from "ferramenta-family/monografie";

import {
  corpus,
  featured,
  firstUseDocuments,
  firstUseRatio,
  measured,
  pair,
  platforms,
} from "./homepage-data";

type Phase = "first" | "reused";
type Dialog = "method" | "none" | "table";

const phases: Array<{ value: Phase; label: string }> = [
  { value: "reused", label: "Every language" },
  { value: "first", label: "First HTML" },
];
const platformLabel = (id: string) => platforms.find((entry) => entry.id === id)?.label ?? id;
const times = (value: number) => `${value.toFixed(2)}×`;

function rows(platform: string, phase: Phase): MonoRaceRow[] {
  const own = { id: "ferriki", label: "Ferriki", sub: "prepared packages", value: 1, own: true };
  if (phase === "first") {
    return [
      own,
      {
        id: "ferriki-lazy",
        label: "Ferriki from source",
        sub: "lazy scanners",
        value: firstUseRatio(platform, "ferriki"),
      },
      {
        id: "ferriki-eager",
        label: "Ferriki from source",
        sub: "full scanners",
        value: firstUseRatio(platform, "ferriki-eager"),
      },
      {
        id: "shiki-wasm",
        label: featured[0].label,
        sub: featured[0].sub,
        value: firstUseRatio(platform, "shiki-wasm"),
      },
    ];
  }
  return [
    own,
    ...featured.map((entry) => ({ ...entry, value: pair(platform, entry.id).ratio })),
  ].sort((left, right) => left.value - right.value);
}

/** Per machine: the summed ratio and on how many files Ferriki needed less time. */
function Figures() {
  return (
    <MonoTableViewport aria-label="Time relative to Ferriki">
      <table className="mono-table fk-table">
        <thead>
          <tr>
            <th scope="col">Highlighter</th>
            {platforms.map((platform) => (
              <th key={platform.id} scope="col" className="mono-num">
                {platform.label}
              </th>
            ))}
            {platforms.map((platform) => (
              <th key={platform.id} scope="col" className="mono-num">
                Ferriki ahead, {platform.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {featured.map((entry) => (
            <tr key={entry.id}>
              <th scope="row">{entry.label}</th>
              {platforms.map((platform) => (
                <td key={platform.id} className="mono-num">
                  {times(pair(platform.id, entry.id).ratio)}
                </td>
              ))}
              {platforms.map((platform) => {
                const { ahead, files } = pair(platform.id, entry.id);
                return (
                  <td key={platform.id} className="mono-num">
                    {`${String(ahead)} of ${String(files)} files`}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </MonoTableViewport>
  );
}

function Method() {
  return (
    <div className="fk-method">
      <p>
        Measured {measured.date} on Blacksmith virtual machines (
        {platforms.map((p) => p.cpu).join(" and ")}) with Ferriki {measured.ferriki} and Ferroni{" "}
        {measured.ferroni}.
      </p>
      <p>
        <strong>Every language:</strong> {corpus.files} files, made of {corpus.curated} common
        formats and the {corpus.tiobe} most-used TIOBE languages Ferriki supports, each as a short
        example and a large file. Every figure sums the median time per file with the highlighter
        already loaded. A row counts only the files both highlighters can process.
      </p>
      <p>
        <strong>First HTML:</strong> imports, setup and rendering of {firstUseDocuments} repository
        files in a fresh process, with downloads and unpacked packages already cached. Shiki’s
        JavaScript engine cannot load this set’s YAML grammar, so it has no figure here.
      </p>
      <p>
        These are highlighting times, not whole builds. Your files and your machine will change the
        result. Prism is faster because its grammars are simpler:{" "}
        <Link to="/guide/ferriki-vs-prism">see where the colors differ</Link>.
      </p>
      <p>
        <a href={measured.runUrl}>The run that produced these figures ↗</a>
      </p>
    </div>
  );
}

function Dialogs({ open, onClose }: { open: Dialog; onClose: () => void }) {
  return (
    <>
      <MonoModal
        open={open === "table"}
        title="Every highlighter, both machines"
        subtitle={`Time for the same files as a multiple of Ferriki’s, measured ${measured.date}.`}
        onClose={onClose}
      >
        <Figures />
      </MonoModal>
      <MonoModal open={open === "method"} title="How this was measured" onClose={onClose}>
        <Method />
      </MonoModal>
    </>
  );
}

type ControlsProps = {
  phase: Phase;
  platform: string;
  onPhase: (phase: Phase) => void;
  onPlatform: (platform: string) => void;
};

function Controls({ phase, platform, onPhase, onPlatform }: ControlsProps) {
  return (
    <>
      <MonoSegmented
        label="Work"
        value={phase}
        onChange={(value) => {
          onPhase(value === "first" ? "first" : "reused");
        }}
        options={phases}
      />
      <MonoSegmented
        label="Machine"
        value={platform}
        onChange={onPlatform}
        options={platforms.map((entry) => ({ value: entry.id, label: entry.label }))}
      />
    </>
  );
}

const dialogs = [
  { id: "table", label: "View data table" },
  { id: "method", label: "How this was measured" },
] as const;

function Actions({ onOpen }: { onOpen: (dialog: Dialog) => void }) {
  return dialogs.map(({ id, label }) => (
    <button
      key={id}
      type="button"
      className={monoGhostButton}
      onClick={() => {
        onOpen(id);
      }}
    >
      {label}
    </button>
  ));
}

/** The chart's words for one selection. */
function wording(phase: Phase, machine: string) {
  return phase === "reused"
    ? {
        title: `Time for the same ${String(corpus.files)} files`,
        description: `Ferriki = 1.00× on ${machine}, with every highlighter already loaded. A shorter bar is faster.`,
      }
    : {
        title: "First HTML in a new process",
        description: `Ferriki = 1.00× on ${machine}: loading, setup and ${String(firstUseDocuments)} repository files, with downloads cached. A shorter bar is faster.`,
      };
}

/** Time for the same work: Ferriki, both Shiki engines and Prism, per machine. */
export function SpeedChart() {
  const [platform, setPlatform] = useState(platforms[0].id);
  const [phase, setPhase] = useState<Phase>("reused");
  const [dialog, setDialog] = useState<Dialog>("none");
  const machine = platformLabel(platform);
  const { title, description } = wording(phase, machine);
  const close = () => {
    setDialog("none");
  };
  return (
    <>
      <MonoRaceChart
        title={title}
        description={description}
        ariaLabel={`${title}, ${machine}`}
        rows={rows(platform, phase)}
        controls={
          <Controls phase={phase} platform={platform} onPhase={setPhase} onPlatform={setPlatform} />
        }
        actions={<Actions onOpen={setDialog} />}
        reportLink={
          <Link to="/evidence/benchmarks#four-regex-policies" className="fk-link">
            Every language and raw result →
          </Link>
        }
      />
      <Dialogs open={dialog} onClose={close} />
    </>
  );
}
