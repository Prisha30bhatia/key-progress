import type {
  AttemptResult,
  ExtraNote,
  Insight,
  NoteResult,
  PlayedNote,
  ScoreNote,
} from "./types";
import { isBlackKey, midiToName, pitchClassName } from "./noteNames";

export interface AnalyzeOptions {
  /**
   * True for MIDI keyboards, which report every key of a chord.
   * False for the microphone, which hears one main pitch at a time: chords are then
   * checked on one note only, and octave slips are forgiven because pitch trackers
   * often jump an octave on piano tones.
   */
  polyphonic: boolean;
  /** Whether the sustain pedal was used (note lengths are then not judged). */
  sustainUsed?: boolean;
}

interface ExpectedEvent {
  beat: number;
  measure: number;
  notes: ScoreNote[];
}

interface PlayedGroup {
  time: number;
  notes: PlayedNote[];
}

/** Played notes closer together than this are treated as one chord. */
const CHORD_WINDOW_SEC = 0.09;
/** A rolled or uneven chord can be split across two groups this far apart. */
const SPLIT_CHORD_SEC = 0.25;

export const groupExpected = (notes: ScoreNote[]): ExpectedEvent[] => {
  const sorted = [...notes].sort((a, b) => a.beat - b.beat || a.midi - b.midi);
  const events: ExpectedEvent[] = [];
  for (const n of sorted) {
    const last = events[events.length - 1];
    if (last && Math.abs(last.beat - n.beat) < 1e-4) last.notes.push(n);
    else events.push({ beat: n.beat, measure: n.measure, notes: [n] });
  }
  return events;
};

export const groupPlayed = (played: PlayedNote[]): PlayedGroup[] => {
  const sorted = [...played].sort((a, b) => a.time - b.time);
  const groups: PlayedGroup[] = [];
  for (const p of sorted) {
    const last = groups[groups.length - 1];
    if (last && p.time - last.time <= CHORD_WINDOW_SEC) last.notes.push(p);
    else groups.push({ time: p.time, notes: [p] });
  }
  return groups;
};

const sameNote = (expected: number, played: number, polyphonic: boolean) =>
  polyphonic ? expected === played : (expected - played) % 12 === 0;

interface PairOutcome {
  correct: { expected: ScoreNote; played: PlayedNote }[];
  wrong: { expected: ScoreNote; played: PlayedNote }[];
  missed: ScoreNote[];
  unchecked: ScoreNote[];
  extra: PlayedNote[];
}

/** Decide, for one expected chord/note and what was played for it, which notes were right. */
const compareEvent = (
  expected: ScoreNote[],
  played: PlayedNote[],
  polyphonic: boolean,
): PairOutcome => {
  const out: PairOutcome = { correct: [], wrong: [], missed: [], unchecked: [], extra: [] };
  const remainingPlayed = [...played];
  const remainingExpected: ScoreNote[] = [];
  for (const e of expected) {
    const idx = remainingPlayed.findIndex((p) => sameNote(e.midi, p.midi, polyphonic));
    if (idx >= 0) {
      out.correct.push({ expected: e, played: remainingPlayed[idx] });
      remainingPlayed.splice(idx, 1);
    } else {
      remainingExpected.push(e);
    }
  }
  if (!polyphonic && out.correct.length > 0) {
    // The microphone can't hear every note of a chord: don't call the rest wrong.
    out.unchecked.push(...remainingExpected);
    out.extra.push(...remainingPlayed);
    return out;
  }
  // Pair each leftover expected note with the closest leftover played note: a wrong note.
  const pairs: { e: ScoreNote; p: PlayedNote; d: number }[] = [];
  for (const e of remainingExpected)
    for (const p of remainingPlayed) pairs.push({ e, p, d: Math.abs(e.midi - p.midi) });
  pairs.sort((a, b) => a.d - b.d);
  const usedE = new Set<ScoreNote>();
  const usedP = new Set<PlayedNote>();
  for (const { e, p } of pairs) {
    if (usedE.has(e) || usedP.has(p)) continue;
    if (!polyphonic && out.wrong.length > 0) break;
    usedE.add(e);
    usedP.add(p);
    out.wrong.push({ expected: e, played: p });
  }
  for (const e of remainingExpected) {
    if (usedE.has(e)) continue;
    if (!polyphonic && out.wrong.length > 0) out.unchecked.push(e);
    else out.missed.push(e);
  }
  for (const p of remainingPlayed) if (!usedP.has(p)) out.extra.push(p);
  return out;
};

const outcomeCost = (o: PairOutcome) =>
  o.missed.length + o.extra.length + o.wrong.length * 1.5;

const skipEventCost = (e: ExpectedEvent, polyphonic: boolean) => (polyphonic ? e.notes.length : 1);

/**
 * Align what was played with the score (an edit-distance alignment over chords),
 * so a single slip doesn't throw off everything after it.
 */
const align = (events: ExpectedEvent[], groups: PlayedGroup[], polyphonic: boolean) => {
  const n = events.length;
  const m = groups.length;
  const INF = Number.POSITIVE_INFINITY;
  const cost: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(INF));
  type Step = "match" | "match2" | "skipE" | "skipP";
  const back: (Step | null)[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  cost[0][0] = 0;
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const c = cost[i][j];
      if (c === INF) continue;
      if (i < n && j < m) {
        const mc = c + outcomeCost(compareEvent(events[i].notes, groups[j].notes, polyphonic));
        if (mc < cost[i + 1][j + 1]) {
          cost[i + 1][j + 1] = mc;
          back[i + 1][j + 1] = "match";
        }
        if (j + 1 < m && groups[j + 1].time - groups[j].time <= SPLIT_CHORD_SEC) {
          const merged = [...groups[j].notes, ...groups[j + 1].notes];
          const mc2 = c + 0.1 + outcomeCost(compareEvent(events[i].notes, merged, polyphonic));
          if (mc2 < cost[i + 1][j + 2]) {
            cost[i + 1][j + 2] = mc2;
            back[i + 1][j + 2] = "match2";
          }
        }
      }
      if (i < n) {
        const sc = c + skipEventCost(events[i], polyphonic);
        if (sc < cost[i + 1][j]) {
          cost[i + 1][j] = sc;
          back[i + 1][j] = "skipE";
        }
      }
      if (j < m) {
        const pc = c + groups[j].notes.length;
        if (pc < cost[i][j + 1]) {
          cost[i][j + 1] = pc;
          back[i][j + 1] = "skipP";
        }
      }
    }
  }
  // Walk back to recover the alignment.
  const steps: { step: Step; i: number; j: number }[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const s = back[i][j];
    if (!s) break;
    if (s === "match") {
      i--; j--;
    } else if (s === "match2") {
      i--; j -= 2;
    } else if (s === "skipE") {
      i--;
    } else {
      j--;
    }
    steps.push({ step: s, i, j });
  }
  return steps.reverse();
};

interface TimingPoint {
  beat: number;
  time: number;
  measure: number;
  noteIds: string[];
}

/** Robust straight-line fit (Theil–Sen), so one late note doesn't skew its neighbours. */
const fitLine = (pts: { x: number; y: number }[]) => {
  const slopes: number[] = [];
  for (let a = 0; a < pts.length; a++)
    for (let b = a + 1; b < pts.length; b++)
      if (pts[b].x !== pts[a].x) slopes.push((pts[b].y - pts[a].y) / (pts[b].x - pts[a].x));
  if (!slopes.length) return null;
  const median = (v: number[]) => {
    const s = [...v].sort((p, q) => p - q);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  };
  const slope = median(slopes);
  const intercept = median(pts.map((p) => p.y - slope * p.x));
  return { slope, intercept };
};

const formatMeasures = (measures: number[]) => {
  const sorted = [...new Set(measures)].sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let k = 1; k <= sorted.length; k++) {
    const cur = sorted[k];
    if (cur === prev + 1) {
      prev = cur;
      continue;
    }
    ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
    start = cur;
    prev = cur;
  }
  const label = sorted.length === 1 ? "measure" : "measures";
  return `${label} ${ranges.slice(0, 5).join(", ")}${ranges.length > 5 ? "…" : ""}`;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const analyzeAttempt = (
  expectedNotes: ScoreNote[],
  played: PlayedNote[],
  options: AnalyzeOptions,
  scoreTempoBpm?: number,
): AttemptResult => {
  const { polyphonic } = options;
  const events = groupExpected(expectedNotes);
  const groups = groupPlayed(played);
  const steps = align(events, groups, polyphonic);

  const results = new Map<string, NoteResult>();
  const extras: ExtraNote[] = [];
  const timingPoints: TimingPoint[] = [];
  const droppedChordNotes: { note: ScoreNote; position: "lowest" | "highest" | "inner" }[] = [];
  const wrongPairs: { expected: ScoreNote; played: number }[] = [];
  const restrikes: PlayedNote[] = [];
  let lastMeasure = events[0]?.measure ?? 1;
  let lastEventNotes: ScoreNote[] = [];
  const playedDurations = new Map<string, number>();

  for (const { step, i, j } of steps) {
    if (step === "skipE") {
      const ev = events[i];
      lastMeasure = ev.measure;
      for (const note of ev.notes) results.set(note.id, { noteId: note.id, expected: note, kind: "missed" });
      continue;
    }
    if (step === "skipP") {
      for (const p of groups[j].notes) {
        extras.push({ played: p, measure: lastMeasure });
        if (lastEventNotes.some((n) => n.midi === p.midi)) restrikes.push(p);
      }
      continue;
    }
    const ev = events[i];
    lastMeasure = ev.measure;
    lastEventNotes = ev.notes;
    const playedNotes = step === "match2" ? [...groups[j].notes, ...groups[j + 1].notes] : groups[j].notes;
    const o = compareEvent(ev.notes, playedNotes, polyphonic);
    for (const { expected } of o.correct)
      results.set(expected.id, { noteId: expected.id, expected, kind: "correct" });
    for (const { expected, played: p } of o.wrong) {
      results.set(expected.id, { noteId: expected.id, expected, kind: "wrong", playedMidi: p.midi });
      wrongPairs.push({ expected, played: p.midi });
    }
    for (const note of o.missed) {
      results.set(note.id, { noteId: note.id, expected: note, kind: "missed" });
      if (o.correct.length > 0 && ev.notes.length > 1) {
        const sortedMidis = ev.notes.map((n) => n.midi).sort((a, b) => a - b);
        const position =
          note.midi === sortedMidis[0] ? "lowest" : note.midi === sortedMidis[sortedMidis.length - 1] ? "highest" : "inner";
        droppedChordNotes.push({ note, position });
      }
    }
    for (const note of o.unchecked) results.set(note.id, { noteId: note.id, expected: note, kind: "unchecked" });
    for (const p of o.extra) extras.push({ played: p, measure: ev.measure });
    if (o.correct.length > 0) {
      timingPoints.push({
        beat: ev.beat,
        time: Math.min(...o.correct.map((c) => c.played.time)),
        measure: ev.measure,
        noteIds: o.correct.map((c) => c.expected.id),
      });
      // Note lengths, only measurable on a keyboard without pedal.
      if (polyphonic && !options.sustainUsed) {
        for (const c of o.correct)
          if (c.played.duration !== undefined) playedDurations.set(c.expected.id, c.played.duration);
      }
    }
  }
  // Any note the alignment never reached (shouldn't happen) counts as missed.
  for (const note of expectedNotes)
    if (!results.has(note.id)) results.set(note.id, { noteId: note.id, expected: note, kind: "missed" });

  // ---- Timing ------------------------------------------------------------
  let secPerBeat: number | null = null;
  let timingChecked = 0;
  let timingOk = 0;
  const earlyMeasures: number[] = [];
  const lateMeasures: number[] = [];
  const hesitationMeasures: number[] = [];
  const slowMeasures: number[] = [];
  const shortNoteMeasures: number[] = [];

  if (timingPoints.length >= 4) {
    const global = fitLine(timingPoints.map((p) => ({ x: p.beat, y: p.time })));
    if (global && global.slope > 0.05) {
      secPerBeat = global.slope;
      const WINDOW = 4;
      timingPoints.forEach((pt, k) => {
        const neighbours = timingPoints
          .slice(Math.max(0, k - WINDOW), k + WINDOW + 1)
          .filter((_, idx) => idx + Math.max(0, k - WINDOW) !== k);
        const local = neighbours.length >= 3 ? fitLine(neighbours.map((p) => ({ x: p.beat, y: p.time }))) : null;
        const spb = local && local.slope > 0.05 ? local.slope : secPerBeat!;
        const predicted = local && local.slope > 0.05 ? local.intercept + local.slope * pt.beat : global.intercept + global.slope * pt.beat;
        const offsetBeats = (pt.time - predicted) / spb;
        const offsetSec = pt.time - predicted;
        // Out of time only if it is off against both the nearby notes (so gradual tempo
        // changes aren't punished) and the whole run (so edge effects of a short window aren't).
        const globalOffsetSec = pt.time - (global.intercept + global.slope * pt.beat);
        const off =
          Math.abs(offsetBeats) > 0.3 &&
          Math.abs(offsetSec) > 0.12 &&
          Math.abs(globalOffsetSec) > 0.12 &&
          Math.sign(globalOffsetSec) === Math.sign(offsetSec);
        timingChecked++;
        if (!off) timingOk++;
        const timing = off ? (offsetBeats < 0 ? "early" : "late") : "on-time";
        if (timing === "early") earlyMeasures.push(pt.measure);
        if (timing === "late") lateMeasures.push(pt.measure);
        for (const id of pt.noteIds) {
          const r = results.get(id)!;
          r.timingOffsetBeats = Math.round(offsetBeats * 100) / 100;
          r.timing = timing;
        }
      });

      // Pauses between consecutive notes much longer than the music asks for.
      for (let k = 1; k < timingPoints.length; k++) {
        const a = timingPoints[k - 1];
        const b = timingPoints[k];
        const expectedGap = (b.beat - a.beat) * secPerBeat;
        const actualGap = b.time - a.time;
        if (actualGap > expectedGap * 2 && actualGap - expectedGap > 0.7) hesitationMeasures.push(b.measure);
      }

      // Measures played much slower than the student's own overall tempo.
      const byMeasure = new Map<number, TimingPoint[]>();
      for (const p of timingPoints) byMeasure.set(p.measure, [...(byMeasure.get(p.measure) ?? []), p]);
      for (const [measure, pts] of byMeasure) {
        if (pts.length < 3 || pts[pts.length - 1].beat - pts[0].beat < 1.5) continue;
        const f = fitLine(pts.map((p) => ({ x: p.beat, y: p.time })));
        if (f && f.slope > secPerBeat * 1.35) slowMeasures.push(measure);
      }

      // Long notes let go of too soon (keyboard only, no pedal).
      for (const r of results.values()) {
        const d = playedDurations.get(r.noteId);
        if (r.kind !== "correct" || d === undefined || r.expected.durationBeats < 1.5) continue;
        if (d < 0.5 * r.expected.durationBeats * secPerBeat) {
          r.releasedEarly = true;
          shortNoteMeasures.push(r.expected.measure);
        }
      }
    }
  }

  // ---- Totals ------------------------------------------------------------
  const noteResults = expectedNotes.map((n) => results.get(n.id)!);
  const judged = noteResults.filter((r) => r.kind !== "unchecked");
  const totals = {
    expected: judged.length,
    correct: judged.filter((r) => r.kind === "correct").length,
    wrong: judged.filter((r) => r.kind === "wrong").length,
    missed: judged.filter((r) => r.kind === "missed").length,
    extra: extras.length,
  };
  const accuracy = totals.expected ? Math.round((totals.correct / totals.expected) * 100) : 0;
  const timingScore = timingChecked >= 4 ? Math.round((timingOk / timingChecked) * 100) : null;
  const playedTempoBpm = secPerBeat ? Math.round(60 / secPerBeat) : null;

  // ---- Trouble spots -----------------------------------------------------
  const problemCount = new Map<number, number>();
  const bump = (m: number, by = 1) => problemCount.set(m, (problemCount.get(m) ?? 0) + by);
  for (const r of noteResults) {
    if (r.kind === "wrong" || r.kind === "missed") bump(r.expected.measure);
    else if (r.timing && r.timing !== "on-time") bump(r.expected.measure, 0.5);
  }
  for (const e of extras) bump(e.measure, 0.5);
  for (const m of hesitationMeasures) bump(m);
  const troubleMeasures = [...problemCount.entries()]
    .map(([measure, problems]) => ({ measure, problems: Math.round(problems * 10) / 10 }))
    .sort((a, b) => b.problems - a.problems || a.measure - b.measure);

  // ---- What the student is doing wrong ------------------------------------
  const insights: Insight[] = [];

  const accidentalMissed = wrongPairs.filter(
    (w) => Math.abs(w.expected.midi - w.played) === 1 && isBlackKey(w.expected.midi) && !isBlackKey(w.played),
  );
  const accidentalAdded = wrongPairs.filter(
    (w) => Math.abs(w.expected.midi - w.played) === 1 && !isBlackKey(w.expected.midi) && isBlackKey(w.played),
  );
  const octaveSlips = polyphonic ? wrongPairs.filter((w) => Math.abs(w.expected.midi - w.played) % 12 === 0) : [];
  const neighbourSlips = wrongPairs.filter((w) => {
    const d = Math.abs(w.expected.midi - w.played);
    return d <= 2 && !accidentalMissed.includes(w) && !accidentalAdded.includes(w);
  });
  const misreads = wrongPairs.filter((w) => {
    const d = Math.abs(w.expected.midi - w.played);
    return d > 2 && d % 12 !== 0;
  });

  const describePairs = (pairs: typeof wrongPairs) => {
    const counts = new Map<string, number>();
    for (const w of pairs) {
      const key = `${pitchClassName(w.played, undefined)} instead of ${pitchClassName(w.expected.midi, w.expected.spelledName)}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k, c]) => (c > 1 ? `${k} (${c}×)` : k))
      .join(", ");
  };

  if (accidentalMissed.length >= 1) {
    insights.push({
      id: "accidentals-missed",
      severity: accidentalMissed.length >= 3 ? "high" : "medium",
      title: "Sharps and flats are being skipped",
      detail: `You played ${describePairs(accidentalMissed)}. Check the key signature and any accidentals before you start, and remember an accidental lasts for the rest of the measure.`,
      measures: accidentalMissed.map((w) => w.expected.measure),
    });
  }
  if (accidentalAdded.length >= 1) {
    insights.push({
      id: "accidentals-added",
      severity: accidentalAdded.length >= 3 ? "high" : "medium",
      title: "Black keys where the music has white keys",
      detail: `You played ${describePairs(accidentalAdded)}. Look for natural signs, and note that an accidental ends at the bar line.`,
      measures: accidentalAdded.map((w) => w.expected.measure),
    });
  }
  if (octaveSlips.length >= 1) {
    insights.push({
      id: "octaves",
      severity: octaveSlips.length >= 3 ? "medium" : "low",
      title: "Right note, wrong octave",
      detail: `${plural(octaveSlips.length, "note")} landed in the wrong octave. Count ledger lines carefully and find your starting hand position from middle C.`,
      measures: octaveSlips.map((w) => w.expected.measure),
    });
  }
  if (neighbourSlips.length >= 2) {
    insights.push({
      id: "neighbour-slips",
      severity: neighbourSlips.length >= 4 ? "high" : "medium",
      title: "Fingers slipping onto neighbouring keys",
      detail: `${plural(neighbourSlips.length, "note")} hit the key right next to the one written (${describePairs(neighbourSlips)}). Slow down and check your hand position and fingering there.`,
      measures: neighbourSlips.map((w) => w.expected.measure),
    });
  }
  if (misreads.length >= 2) {
    insights.push({
      id: "misreads",
      severity: misreads.length >= 4 ? "high" : "medium",
      title: "Notes being misread",
      detail: `${plural(misreads.length, "note")} were well away from the written pitch (${describePairs(misreads)}). Name the notes out loud before playing this section.`,
      measures: misreads.map((w) => w.expected.measure),
    });
  }

  const hands = (["right", "left"] as const).map((hand) => {
    const notes = judged.filter((r) => r.expected.hand === hand);
    const errors = notes.filter((r) => r.kind !== "correct").length;
    return { hand, total: notes.length, errors, rate: notes.length ? errors / notes.length : 0 };
  });
  const [rh, lh] = hands;
  if (rh.total >= 4 && lh.total >= 4) {
    const worse = lh.rate > rh.rate ? lh : rh;
    const better = worse === lh ? rh : lh;
    if (worse.errors >= 3 && worse.rate >= Math.max(2 * better.rate, 0.15)) {
      insights.push({
        id: "hand-balance",
        severity: "medium",
        title: `Most mistakes are in the ${worse.hand} hand`,
        detail: `${worse.errors} of ${worse.total} ${worse.hand}-hand notes went wrong, against ${better.errors} of ${better.total} in the ${better.hand} hand. Practise the ${worse.hand} hand alone until it is steady, then put the hands back together.`,
      });
    }
  }

  if (polyphonic && droppedChordNotes.length >= 2) {
    const counts = { lowest: 0, highest: 0, inner: 0 };
    for (const d of droppedChordNotes) counts[d.position]++;
    const top = (Object.entries(counts) as [keyof typeof counts, number][]).sort((a, b) => b[1] - a[1])[0];
    insights.push({
      id: "chord-notes",
      severity: "medium",
      title: "Notes left out of chords",
      detail: `${plural(droppedChordNotes.length, "chord note")} didn't sound, most often the ${top[0]} note. Place every finger before you press, and press the keys together.`,
      measures: droppedChordNotes.map((d) => d.note.measure),
    });
  }

  // Long runs of missed notes: a skipped passage.
  const skipped: number[] = [];
  let run: NoteResult[] = [];
  const flush = () => {
    if (run.length >= 4) skipped.push(...run.map((r) => r.expected.measure));
    run = [];
  };
  for (const ev of events) {
    const evResults = ev.notes.map((n) => results.get(n.id)!);
    if (evResults.every((r) => r.kind === "missed")) run.push(...evResults);
    else flush();
  }
  flush();
  if (skipped.length) {
    insights.push({
      id: "skipped",
      severity: "high",
      title: "A passage was skipped",
      detail: `Nothing matched in ${formatMeasures(skipped)}. If you got lost, find your place by looking at the measure numbers, and practise that section on its own.`,
      measures: skipped,
    });
  }

  if (restrikes.length >= 2) {
    insights.push({
      id: "restarts",
      severity: "low",
      title: "Going back to fix mistakes",
      detail: `You replayed notes ${restrikes.length} times. When you play straight through, keep going after a slip: the rhythm matters more than fixing one note.`,
    });
  } else if (extras.length - restrikes.length >= 3) {
    insights.push({
      id: "extras",
      severity: "low",
      title: "Extra notes",
      detail: `${plural(extras.length, "note")} were played that aren't in the music. Keep your fingers close to the keys without pressing them.`,
      measures: extras.map((e) => e.measure),
    });
  }

  if (hesitationMeasures.length) {
    insights.push({
      id: "hesitations",
      severity: hesitationMeasures.length >= 3 ? "high" : "medium",
      title: "Stopping and hesitating",
      detail: `You paused in ${formatMeasures(hesitationMeasures)}. Slow the whole piece down to a tempo where you can play those spots without stopping.`,
      measures: hesitationMeasures,
    });
  }
  if (slowMeasures.length) {
    insights.push({
      id: "slowing",
      severity: "medium",
      title: "Slowing down in harder spots",
      detail: `Your tempo dropped in ${formatMeasures(slowMeasures)}. Practise those measures with a metronome until they match the rest.`,
      measures: slowMeasures,
    });
  }
  if (earlyMeasures.length >= 3 && earlyMeasures.length > 2 * lateMeasures.length) {
    insights.push({
      id: "rushing",
      severity: "medium",
      title: "Rushing",
      detail: `${plural(earlyMeasures.length, "note")} came in too early, mostly in ${formatMeasures(earlyMeasures)}. Count the beats and give long notes and rests their full value.`,
      measures: earlyMeasures,
    });
  } else if (lateMeasures.length >= 3 && lateMeasures.length > 2 * earlyMeasures.length) {
    insights.push({
      id: "dragging",
      severity: "medium",
      title: "Coming in late",
      detail: `${plural(lateMeasures.length, "note")} came in late, mostly in ${formatMeasures(lateMeasures)}. Look one note ahead while you play so you are ready for it.`,
      measures: lateMeasures,
    });
  } else if (earlyMeasures.length + lateMeasures.length >= 3) {
    insights.push({
      id: "uneven",
      severity: "medium",
      title: "Uneven rhythm",
      detail: `${plural(earlyMeasures.length + lateMeasures.length, "note")} were out of time, in ${formatMeasures([...earlyMeasures, ...lateMeasures])}. Clap or tap the rhythm of those measures, then play them with a metronome.`,
      measures: [...earlyMeasures, ...lateMeasures],
    });
  }
  if (shortNoteMeasures.length >= 2) {
    insights.push({
      id: "short-notes",
      severity: "low",
      title: "Letting go of long notes early",
      detail: `Long notes in ${formatMeasures(shortNoteMeasures)} were released before their full value. Keep the key down and count to the end of the note.`,
      measures: shortNoteMeasures,
    });
  }

  if (playedTempoBpm && scoreTempoBpm) {
    if (playedTempoBpm > scoreTempoBpm * 1.15 && accuracy < 90) {
      insights.push({
        id: "too-fast",
        severity: "medium",
        title: "Faster than the music asks",
        detail: `You played at about ${playedTempoBpm} beats per minute; the score asks for ${Math.round(scoreTempoBpm)}. Slowing down will clear up most of the mistakes.`,
      });
    } else if (playedTempoBpm < scoreTempoBpm * 0.6 && accuracy >= 90) {
      insights.push({
        id: "speed-up",
        severity: "low",
        title: "Ready to speed up",
        detail: `Notes are solid at about ${playedTempoBpm} beats per minute. The target is ${Math.round(scoreTempoBpm)}: raise the metronome a few clicks at a time.`,
      });
    }
  }

  const worst = troubleMeasures.filter((t) => t.problems >= 2).slice(0, 3);
  if (worst.length && accuracy < 100) {
    insights.push({
      id: "trouble-spots",
      severity: "medium",
      title: "Spots to practise first",
      detail: `Most problems were in ${formatMeasures(worst.map((w) => w.measure))}. Use the measure range below to loop just those, slowly and hands separately.`,
      measures: worst.map((w) => w.measure),
    });
  }

  if (totals.expected > 0 && played.length === 0) {
    insights.unshift({
      id: "nothing-heard",
      severity: "high",
      title: "No notes were heard",
      detail: "Check that your keyboard is connected or that the microphone can hear the piano, then try again.",
    });
  } else if (accuracy >= 95 && (timingScore === null || timingScore >= 90) && insights.length === 0) {
    insights.push({
      id: "clean",
      severity: "low",
      title: "Clean run",
      detail: "The notes and rhythm were right. Next, work on dynamics and phrasing, or bring it up to tempo.",
    });
  }

  const rank = { high: 0, medium: 1, low: 2 } as const;
  insights.sort((a, b) => rank[a.severity] - rank[b.severity]);

  return {
    noteResults,
    extras,
    totals,
    accuracy,
    timingScore,
    playedTempoBpm,
    troubleMeasures,
    insights,
  };
};

/** Short label for a note result, e.g. "Played E♭4 instead of E4". */
export const describeResult = (r: NoteResult): string => {
  const name = midiToName(r.expected.midi, r.expected.spelledName);
  if (r.kind === "wrong" && r.playedMidi !== undefined) return `Played ${midiToName(r.playedMidi)} instead of ${name}`;
  if (r.kind === "missed") return `Missed ${name}`;
  if (r.timing === "early") return `${name} came in early`;
  if (r.timing === "late") return `${name} came in late`;
  return name;
};
