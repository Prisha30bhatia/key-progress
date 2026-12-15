import { Midi } from "@tonejs/midi";
import type { OpenSheetMusicDisplay, Note as OsmdNote } from "opensheetmusicdisplay";
import type { Hand, LoadedScore, ScoreNote } from "./types";

export type ScoreFormat = "musicxml" | "midi" | "pdf" | "image" | "unknown";

/** File extensions teachers can upload for note-by-note feedback. */
export const PLAYABLE_EXTENSIONS = [".musicxml", ".xml", ".mxl", ".mid", ".midi"];
/** Everything the assignment upload accepts (PDF/images still display, without feedback). */
export const SHEET_MUSIC_ACCEPT = ".pdf,image/*,.musicxml,.xml,.mxl,.mid,.midi";

export const detectScoreFormat = (filenameOrUrl: string): ScoreFormat => {
  const clean = filenameOrUrl.split("?")[0].toLowerCase();
  if (/\.(musicxml|xml|mxl)$/.test(clean)) return "musicxml";
  if (/\.(mid|midi)$/.test(clean)) return "midi";
  if (/\.pdf$/.test(clean)) return "pdf";
  if (/\.(png|jpe?g|gif|bmp|webp|svg)$/.test(clean)) return "image";
  return "unknown";
};

export const isPlayableFormat = (f: ScoreFormat) => f === "musicxml" || f === "midi";

/**
 * Turn a MusicXML or compressed .mxl file into what OSMD's load() accepts:
 * plain XML text, or a binary string for zipped .mxl files.
 */
export const musicXmlSource = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // "PK"
  if (!isZip) return new TextDecoder("utf-8").decode(bytes);
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return binary;
};

const handForStaff = (staffIndex: number, staffCount: number): Hand => {
  if (staffCount < 2) return "unknown";
  if (staffIndex === 0) return "right";
  if (staffIndex === 1) return "left";
  return "unknown";
};

/** The note as written, e.g. "F#5" or "Bb3" (OSMD counts octaves from 3 below MusicXML's). */
const spelledName = (note: OsmdNote): string | undefined => {
  const letter = note.Pitch?.ToStringShort(0)?.replace(/-?\d+$/, "");
  return letter ? `${letter}${note.Pitch.Octave + 3}` : undefined;
};

/**
 * Read the notes to play from a score that OSMD has loaded. Returns the notes and a map from
 * each note's id to OSMD's note object, so results can be coloured onto the rendered score.
 */
export const extractNotesFromOsmd = (
  osmd: OpenSheetMusicDisplay,
): { score: LoadedScore; osmdNotes: Map<string, OsmdNote[]> } => {
  const sheet = osmd.Sheet;
  const notes: ScoreNote[] = [];
  /** Each id maps to the written note plus any notes tied onto it, so they colour together. */
  const osmdNotes = new Map<string, OsmdNote[]>();
  const tieStartIds = new Map<OsmdNote, string>();
  const staffCount = sheet.Staves.length;
  let counter = 0;

  for (const measure of sheet.SourceMeasures) {
    const measureStartBeats = measure.AbsoluteTimestamp.RealValue * 4;
    for (const container of measure.VerticalSourceStaffEntryContainers) {
      const beat = measureStartBeats + container.Timestamp.RealValue * 4;
      container.StaffEntries.forEach((staffEntry, staffIndex) => {
        if (!staffEntry) return;
        const staffId = staffEntry.ParentStaff ? sheet.Staves.indexOf(staffEntry.ParentStaff) : staffIndex;
        for (const voiceEntry of staffEntry.VoiceEntries) {
          if (voiceEntry.IsGrace) continue;
          for (const note of voiceEntry.Notes) {
            if (note.isRest() || !note.Pitch) continue;
            const tie = note.NoteTie;
            if (tie && tie.StartNote !== note) {
              // Continuation of a tied note: not played again, but coloured with the first one.
              const startId = tieStartIds.get(tie.StartNote);
              if (startId) osmdNotes.get(startId)?.push(note);
              continue;
            }
            const lengthBeats = tie
              ? tie.Notes.reduce((sum, n) => sum + n.Length.RealValue * 4, 0)
              : note.Length.RealValue * 4;
            const id = `n${counter++}`;
            notes.push({
              id,
              // OSMD half tones count from C0 = 0 with its octave offset; MIDI middle C (C4) = 60.
              midi: note.halfTone + 12,
              beat: Math.round(beat * 1000) / 1000,
              durationBeats: lengthBeats,
              measure: measure.MeasureNumber,
              hand: handForStaff(staffId < 0 ? staffIndex : staffId, staffCount),
              spelledName: spelledName(note),
            });
            osmdNotes.set(id, [note]);
            if (tie) tieStartIds.set(note, id);
          }
        }
      });
    }
  }

  const first = sheet.SourceMeasures[0];
  const ts = first?.ActiveTimeSignature;
  return {
    score: {
      notes,
      tempoBpm: sheet.HasBPMInfo ? sheet.DefaultStartTempoInBpm : undefined,
      measureCount: sheet.SourceMeasures.length,
      beatsPerMeasure: ts ? ts.RealValue * 4 : 4,
    },
    osmdNotes,
  };
};

/** Read the notes to play from a standard MIDI file. */
export const parseMidiScore = (buffer: ArrayBuffer): LoadedScore => {
  const midi = new Midi(buffer);
  const ppq = midi.header.ppq || 480;
  const ts = midi.header.timeSignatures[0]?.timeSignature ?? [4, 4];
  const beatsPerMeasure = (ts[0] * 4) / ts[1];
  const tracks = midi.tracks.filter((t) => t.notes.length > 0 && t.channel !== 9);
  const twoHands = tracks.length === 2;
  const notes: ScoreNote[] = [];
  let counter = 0;
  tracks.forEach((track, trackIndex) => {
    for (const n of track.notes) {
      // Snap to a 32nd-note grid so slightly humanised MIDI files still group into chords.
      const beat = Math.round((n.ticks / ppq) * 8) / 8;
      let hand: Hand = "unknown";
      if (twoHands) hand = trackIndex === 0 ? "right" : "left";
      notes.push({
        id: `m${counter++}`,
        midi: n.midi,
        beat,
        durationBeats: Math.max(n.durationTicks / ppq, 0.125),
        measure: Math.floor(beat / beatsPerMeasure + 1e-6) + 1,
        hand,
      });
    }
  });
  notes.sort((a, b) => a.beat - b.beat || a.midi - b.midi);
  const lastBeat = notes.reduce((m, n) => Math.max(m, n.beat + n.durationBeats), 0);
  return {
    notes,
    tempoBpm: midi.header.tempos[0]?.bpm,
    measureCount: Math.max(1, Math.ceil(lastBeat / beatsPerMeasure - 1e-6)),
    beatsPerMeasure,
  };
};
