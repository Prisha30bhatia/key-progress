export type NoteStatus = "next" | "hit" | "correct" | "wrong" | "missed" | "timing" | "unchecked" | "outside";

export const NOTE_COLORS: Record<NoteStatus, string> = {
  next: "#2563eb",
  hit: "#16a34a",
  correct: "#16a34a",
  wrong: "#dc2626",
  missed: "#9333ea",
  timing: "#d97706",
  unchecked: "#6b7280",
  outside: "#c4c4c4",
};

export const LEGEND: { status: NoteStatus; label: string }[] = [
  { status: "correct", label: "Correct" },
  { status: "wrong", label: "Wrong note" },
  { status: "missed", label: "Missed" },
  { status: "timing", label: "Right note, off the beat" },
];
