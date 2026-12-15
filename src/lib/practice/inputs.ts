import { PitchDetector } from "pitchy";
import { frequencyToMidi } from "./noteNames";
import type { PlayedNote } from "./types";

export interface NoteListener {
  /** Called as each key press is detected. */
  onNote: (note: PlayedNote) => void;
}

export interface PracticeInput {
  start(listener: NoteListener): Promise<void>;
  /** Stops listening and returns everything that was played. */
  stop(): PlayedNote[];
  readonly sustainUsed: boolean;
}

export const midiSupported = () => typeof navigator !== "undefined" && "requestMIDIAccess" in navigator;

/** Names of the MIDI keyboards currently plugged in. */
export const listMidiInputs = async (): Promise<string[]> => {
  if (!midiSupported()) return [];
  try {
    const access = await navigator.requestMIDIAccess();
    return [...access.inputs.values()].map((i) => i.name || "MIDI keyboard");
  } catch {
    return [];
  }
};

/** Captures key presses from any connected MIDI keyboard (exact, works with chords). */
export class MidiKeyboardInput implements PracticeInput {
  private access: MIDIAccess | null = null;
  private played: PlayedNote[] = [];
  private held = new Map<number, PlayedNote>();
  private t0 = 0;
  private listener: NoteListener | null = null;
  sustainUsed = false;

  private handle = (e: MIDIMessageEvent) => {
    const data = e.data;
    if (!data || data.length < 2) return;
    const status = data[0] & 0xf0;
    const channel = data[0] & 0x0f;
    if (channel === 9) return; // drum channel
    const now = performance.now() / 1000 - this.t0;
    const key = data[1];
    const velocity = data[2] ?? 0;
    if (status === 0x90 && velocity > 0) {
      const note: PlayedNote = { midi: key, time: now, velocity };
      this.played.push(note);
      this.held.set(key, note);
      this.listener?.onNote(note);
    } else if (status === 0x80 || (status === 0x90 && velocity === 0)) {
      const note = this.held.get(key);
      if (note) {
        note.duration = now - note.time;
        this.held.delete(key);
      }
    } else if (status === 0xb0 && key === 64 && velocity >= 64) {
      this.sustainUsed = true;
    }
  };

  private attach = () => {
    if (!this.access) return;
    for (const input of this.access.inputs.values()) input.onmidimessage = this.handle;
  };

  async start(listener: NoteListener) {
    if (!midiSupported()) {
      throw new Error("This browser can't connect to MIDI keyboards. Use Chrome or Edge, or switch to the microphone.");
    }
    this.access = await navigator.requestMIDIAccess();
    if (this.access.inputs.size === 0) {
      throw new Error("No MIDI keyboard found. Plug it in by USB (or Bluetooth MIDI), then try again.");
    }
    this.listener = listener;
    this.played = [];
    this.held.clear();
    this.sustainUsed = false;
    this.t0 = performance.now() / 1000;
    this.attach();
    this.access.onstatechange = this.attach;
  }

  stop() {
    if (this.access) {
      for (const input of this.access.inputs.values()) input.onmidimessage = null;
      this.access.onstatechange = null;
    }
    const end = performance.now() / 1000 - this.t0;
    for (const note of this.held.values()) note.duration = end - note.time;
    this.held.clear();
    this.listener = null;
    return [...this.played];
  }
}

/**
 * Listens to an acoustic or digital piano through the microphone and detects the main pitch
 * of each note as it starts. It hears one note at a time, so it is best for melodies; with
 * chords it usually picks up one of the notes.
 */
export class MicrophoneInput implements PracticeInput {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private timer: number | null = null;
  private played: PlayedNote[] = [];
  private listener: NoteListener | null = null;
  private t0 = 0;
  readonly sustainUsed = false;

  /** Latest input level from 0 to 1, for a level meter. */
  level = 0;

  async start(listener: NoteListener) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser can't use the microphone.");
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    this.listener = listener;
    this.played = [];
    const ctx = new AudioContext();
    this.ctx = ctx;
    const source = ctx.createMediaStreamSource(this.stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    const buffer = new Float32Array(analyser.fftSize);
    const detector = PitchDetector.forFloat32Array(analyser.fftSize);
    detector.minVolumeDecibels = -45;

    this.t0 = performance.now() / 1000;
    let noiseFloor = 0.004;
    let currentMidi: number | null = null;
    let candidate: number | null = null;
    let candidateSince = 0;
    let candidateFrames = 0;
    let silentFrames = 0;
    let valley = 1;
    let peak = 0;
    let armed = false;
    let calibrationFrames = 0;

    const tick = () => {
      analyser.getFloatTimeDomainData(buffer);
      let sum = 0;
      for (let i = 0; i < buffer.length; i++) sum += buffer[i] * buffer[i];
      const rms = Math.sqrt(sum / buffer.length);
      this.level = Math.min(1, rms * 8);
      const now = performance.now() / 1000 - this.t0;

      // Learn the room's background level during the first half second.
      if (calibrationFrames < 30) {
        calibrationFrames++;
        noiseFloor = Math.max(noiseFloor, rms * 1.5);
        return;
      }

      const [freq, clarity] = detector.findPitch(buffer, ctx.sampleRate);
      const loudEnough = rms > Math.max(0.01, noiseFloor * 2.5);
      const valid = loudEnough && clarity > 0.88 && freq > 26 && freq < 4300;

      if (!valid) {
        silentFrames++;
        if (silentFrames > 6) {
          currentMidi = null;
          candidate = null;
        }
        if (armed) valley = Math.min(valley, rms);
        return;
      }
      silentFrames = 0;
      const midi = Math.round(frequencyToMidi(freq));

      // The same key struck again: the level jumps back up after having died away.
      peak = Math.max(peak, rms);
      if (!armed && rms < peak * 0.6) {
        armed = true;
        valley = rms;
      }
      if (armed) valley = Math.min(valley, rms);
      const restrike = armed && currentMidi === midi && rms > valley * 2.2 && rms > noiseFloor * 4;
      if (midi === candidate) candidateFrames++;
      else {
        candidate = midi;
        candidateFrames = 1;
        candidateSince = now;
      }
      if ((candidateFrames >= 2 && candidate !== currentMidi) || restrike) {
        const note: PlayedNote = { midi, time: restrike ? now : candidateSince };
        this.played.push(note);
        this.listener?.onNote(note);
        currentMidi = midi;
        peak = rms;
        armed = false;
      }
    };
    this.timer = window.setInterval(tick, 15);
  }

  stop() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.ctx?.close();
    this.ctx = null;
    this.listener = null;
    this.level = 0;
    return [...this.played];
  }
}
