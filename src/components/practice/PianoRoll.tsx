import { useMemo } from "react";
import type { LoadedScore } from "@/lib/practice/types";
import { isBlackKey, midiToName } from "@/lib/practice/noteNames";
import { NOTE_COLORS, type NoteStatus } from "./noteColors";

interface PianoRollProps {
  score: LoadedScore;
  statuses: Record<string, NoteStatus>;
}

const PX_PER_BEAT = 48;
const ROW = 9;
const LABEL_W = 40;

/** A simple piano-roll view for MIDI files, which have no printed notation. */
export const PianoRoll = ({ score, statuses }: PianoRollProps) => {
  const { minMidi, maxMidi, width, height } = useMemo(() => {
    const midis = score.notes.map((n) => n.midi);
    const min = Math.min(...midis, 60) - 2;
    const max = Math.max(...midis, 72) + 2;
    const beats = score.measureCount * score.beatsPerMeasure;
    return { minMidi: min, maxMidi: max, width: LABEL_W + beats * PX_PER_BEAT + 20, height: (max - min + 1) * ROW + 20 };
  }, [score]);

  const y = (midi: number) => (maxMidi - midi) * ROW + 16;
  const rows = [];
  for (let m = minMidi; m <= maxMidi; m++) rows.push(m);

  return (
    <div className="w-full overflow-x-auto rounded border bg-white">
      <svg width={width} height={height} role="img" aria-label="Piano roll of the piece">
        {rows.map((m) => (
          <g key={m}>
            <rect x={LABEL_W} y={y(m)} width={width - LABEL_W} height={ROW} fill={isBlackKey(m) ? "#f3f4f6" : "#ffffff"} />
            {m % 12 === 0 && (
              <text x={4} y={y(m) + ROW - 1} fontSize={9} fill="#6b7280">
                {midiToName(m)}
              </text>
            )}
          </g>
        ))}
        {Array.from({ length: score.measureCount + 1 }, (_, i) => {
          const x = LABEL_W + i * score.beatsPerMeasure * PX_PER_BEAT;
          return (
            <g key={`bar-${i}`}>
              <line x1={x} x2={x} y1={14} y2={height} stroke="#d1d5db" />
              {i < score.measureCount && (
                <text x={x + 3} y={11} fontSize={10} fill="#6b7280">
                  {i + 1}
                </text>
              )}
            </g>
          );
        })}
        {score.notes.map((n) => {
          const status = statuses[n.id];
          return (
            <rect
              key={n.id}
              x={LABEL_W + n.beat * PX_PER_BEAT + 1}
              y={y(n.midi) + 1}
              width={Math.max(4, n.durationBeats * PX_PER_BEAT - 2)}
              height={ROW - 2}
              rx={2}
              fill={status ? NOTE_COLORS[status] : n.hand === "left" ? "#475569" : "#1f2937"}
            >
              <title>{`${midiToName(n.midi)}, measure ${n.measure}`}</title>
            </rect>
          );
        })}
      </svg>
    </div>
  );
};
