/** Which hand / staff a note belongs to. */
export type Hand = "right" | "left" | "unknown";

/** One note the student is expected to play, taken from the uploaded score. */
export interface ScoreNote {
  /** Stable id, used to colour the note in the score view. */
  id: string;
  /** MIDI note number (60 = middle C). */
  midi: number;
  /** Onset, in quarter-note beats from the start of the piece. */
  beat: number;
  /** Length in quarter-note beats (tied notes are merged). */
  durationBeats: number;
  /** 1-based measure number. */
  measure: number;
  hand: Hand;
  /** Spelled name from the score, e.g. "F#4", when the file provides one. */
  spelledName?: string;
}

export interface LoadedScore {
  notes: ScoreNote[];
  /** Tempo printed in the score (quarter notes per minute), if any. */
  tempoBpm?: number;
  measureCount: number;
  /** Quarter-note beats per measure, from the first time signature. */
  beatsPerMeasure: number;
}

/** One key press captured from the student. */
export interface PlayedNote {
  midi: number;
  /** Seconds since the attempt started. */
  time: number;
  /** Seconds the key was held, when known (MIDI keyboards only). */
  duration?: number;
  velocity?: number;
}

export type InputMethod = "midi" | "microphone";

/** "unchecked": a chord note the microphone could not verify; not counted either way. */
export type NoteResultKind = "correct" | "wrong" | "missed" | "unchecked";

export interface NoteResult {
  noteId: string;
  expected: ScoreNote;
  kind: NoteResultKind;
  /** For "wrong": the MIDI note that was played instead. */
  playedMidi?: number;
  /** Timing relative to the student's own tempo, in beats (+ = late, - = early). */
  timingOffsetBeats?: number;
  timing?: "on-time" | "early" | "late";
  /** For long notes on a MIDI keyboard: let go of the key too soon. */
  releasedEarly?: boolean;
}

export interface ExtraNote {
  played: PlayedNote;
  /** Measure the extra note fell in (nearest matched position). */
  measure: number;
}

export interface Insight {
  id: string;
  severity: "high" | "medium" | "low";
  title: string;
  detail: string;
  measures?: number[];
}

export interface AttemptResult {
  noteResults: NoteResult[];
  extras: ExtraNote[];
  totals: {
    expected: number;
    correct: number;
    wrong: number;
    missed: number;
    extra: number;
  };
  /** 0–100, share of expected notes played correctly. */
  accuracy: number;
  /** 0–100, share of correctly played notes that were in time. null when too few notes to judge. */
  timingScore: number | null;
  /** The student's average tempo in quarter notes per minute. */
  playedTempoBpm: number | null;
  /** Measures ranked by number of problems, worst first. */
  troubleMeasures: { measure: number; problems: number }[];
  insights: Insight[];
}
