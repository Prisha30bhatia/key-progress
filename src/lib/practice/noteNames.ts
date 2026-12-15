const SHARP_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const FLAT_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];

export const isBlackKey = (midi: number) => [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12);

/** "C4", "F♯3"… Uses the score's own spelling when one is given. */
export const midiToName = (midi: number, spelled?: string, preferFlats = false): string => {
  if (spelled) return spelled.replace("#", "♯").replace(/b(?=-?\d)/, "♭");
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${(preferFlats ? FLAT_NAMES : SHARP_NAMES)[pc]}${octave}`;
};

/** Name without the octave, e.g. "F♯". */
export const pitchClassName = (midi: number, spelled?: string): string =>
  midiToName(midi, spelled).replace(/-?\d+$/, "");

export const frequencyToMidi = (freq: number) => 69 + 12 * Math.log2(freq / 440);
