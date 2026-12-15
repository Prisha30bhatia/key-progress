import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { AlertTriangle, Keyboard, Loader2, Mic, Play, RotateCcw, Square, Target } from "lucide-react";
import { analyzeAttempt, describeResult, groupExpected } from "@/lib/practice/analysis";
import { detectScoreFormat, musicXmlSource, parseMidiScore } from "@/lib/practice/scoreLoaders";
import {
  MicrophoneInput,
  MidiKeyboardInput,
  listMidiInputs,
  midiSupported,
  type PracticeInput,
} from "@/lib/practice/inputs";
import { midiToName } from "@/lib/practice/noteNames";
import type { AttemptResult, InputMethod, LoadedScore, NoteResult, PlayedNote } from "@/lib/practice/types";
import { OsmdScore } from "./OsmdScore";
import { PianoRoll } from "./PianoRoll";
import { LEGEND, NOTE_COLORS, type NoteStatus } from "./noteColors";

interface PracticeSessionProps {
  assignmentId: string;
  fileUrl: string;
  filename: string;
  /** Save each attempt so the teacher can see it (students only). */
  saveAttempts: boolean;
  onAttemptSaved?: () => void;
}

type Phase = "idle" | "starting" | "listening" | "done";

const statusForResult = (r: NoteResult): NoteStatus => {
  if (r.kind === "correct") return r.timing && r.timing !== "on-time" ? "timing" : "correct";
  return r.kind;
};

export const PracticeSession = ({ assignmentId, fileUrl, filename, saveAttempts, onAttemptSaved }: PracticeSessionProps) => {
  const { toast } = useToast();
  const format = detectScoreFormat(filename || fileUrl);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [xmlSource, setXmlSource] = useState<string | null>(null);
  const [score, setScore] = useState<LoadedScore | null>(null);

  const [fromMeasure, setFromMeasure] = useState(1);
  const [toMeasure, setToMeasure] = useState(1);
  const [method, setMethod] = useState<InputMethod>(midiSupported() ? "midi" : "microphone");
  const [midiDevices, setMidiDevices] = useState<string[]>([]);

  const [phase, setPhase] = useState<Phase>("idle");
  const [liveStatuses, setLiveStatuses] = useState<Record<string, NoteStatus>>({});
  const [liveMessage, setLiveMessage] = useState<{ text: string; good: boolean } | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [saving, setSaving] = useState(false);

  const inputRef = useRef<PracticeInput | null>(null);
  const pointerRef = useRef(0);
  const hitRef = useRef<Set<string>>(new Set());
  const finishTimerRef = useRef<number | null>(null);

  // ---- Load the file -----------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    setScore(null);
    setXmlSource(null);
    setLoadError(null);
    setResult(null);
    setPhase("idle");
    (async () => {
      try {
        const res = await fetch(fileUrl);
        if (!res.ok) throw new Error(`Couldn't download the file (${res.status}).`);
        const buffer = await res.arrayBuffer();
        if (cancelled) return;
        if (format === "midi") setScore(parseMidiScore(buffer));
        else setXmlSource(musicXmlSource(buffer));
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : "Couldn't load the file.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fileUrl, format]);

  useEffect(() => {
    if (score) {
      setFromMeasure(score.notes[0]?.measure ?? 1);
      setToMeasure(Math.max(...score.notes.map((n) => n.measure), 1));
    }
  }, [score]);

  useEffect(() => {
    if (method === "midi") listMidiInputs().then(setMidiDevices);
  }, [method]);

  // Stop listening if the student leaves the page mid-attempt.
  useEffect(
    () => () => {
      inputRef.current?.stop();
      if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
    },
    [],
  );

  const firstMeasure = score?.notes[0]?.measure ?? 1;
  const lastMeasure = score ? Math.max(...score.notes.map((n) => n.measure), 1) : 1;

  const expected = useMemo(
    () => (score ? score.notes.filter((n) => n.measure >= fromMeasure && n.measure <= toMeasure) : []),
    [score, fromMeasure, toMeasure],
  );
  const events = useMemo(() => groupExpected(expected), [expected]);

  const outsideStatuses = useMemo(() => {
    const s: Record<string, NoteStatus> = {};
    if (score) for (const n of score.notes) if (n.measure < fromMeasure || n.measure > toMeasure) s[n.id] = "outside";
    return s;
  }, [score, fromMeasure, toMeasure]);

  const resultStatuses = useMemo(() => {
    const s: Record<string, NoteStatus> = {};
    if (result) for (const r of result.noteResults) s[r.noteId] = statusForResult(r);
    return s;
  }, [result]);

  const statuses = useMemo(
    () => ({ ...outsideStatuses, ...(phase === "done" ? resultStatuses : liveStatuses) }),
    [outsideStatuses, resultStatuses, liveStatuses, phase],
  );

  // ---- Live following while the student plays --------------------------------
  const markNext = useCallback(
    (statusesSoFar: Record<string, NoteStatus>) => {
      const next = { ...statusesSoFar };
      for (const [id, st] of Object.entries(next)) if (st === "next") delete next[id];
      const ev = events[pointerRef.current];
      if (ev) for (const n of ev.notes) if (!hitRef.current.has(n.id)) next[n.id] = "next";
      return next;
    },
    [events],
  );

  const finish = useCallback(async () => {
    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
    finishTimerRef.current = null;
    const input = inputRef.current;
    inputRef.current = null;
    if (!input) return;
    const played: PlayedNote[] = input.stop();
    const polyphonic = method === "midi";
    const res = analyzeAttempt(expected, played, { polyphonic, sustainUsed: input.sustainUsed }, score?.tempoBpm);
    setResult(res);
    setPhase("done");
    setLiveMessage(null);

    if (!saveAttempts || played.length === 0) return;
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const mistakes = res.noteResults
        .filter((r) => r.kind === "wrong" || r.kind === "missed" || (r.timing && r.timing !== "on-time"))
        .slice(0, 200)
        .map((r) => ({ measure: r.expected.measure, text: describeResult(r) }));
      const { error } = await supabase.from("practice_attempts").insert({
        assignment_id: assignmentId,
        student_id: user.id,
        file_url: fileUrl,
        input_method: method,
        measure_start: fromMeasure,
        measure_end: toMeasure,
        total_notes: res.totals.expected,
        correct_notes: res.totals.correct,
        wrong_notes: res.totals.wrong,
        missed_notes: res.totals.missed,
        extra_notes: res.totals.extra,
        accuracy: res.accuracy,
        timing_score: res.timingScore,
        tempo_bpm: res.playedTempoBpm,
        feedback: {
          insights: res.insights.map(({ id, severity, title, detail }) => ({ id, severity, title, detail })),
          trouble_measures: res.troubleMeasures.slice(0, 5),
          mistakes,
        },
      });
      if (error) throw error;
      onAttemptSaved?.();
    } catch (e) {
      console.error("Saving practice attempt failed", e);
      toast({
        title: "Couldn't save this attempt",
        description: "Your feedback is below, but your teacher won't see this run.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }, [method, expected, score, saveAttempts, assignmentId, fileUrl, fromMeasure, toMeasure, onAttemptSaved, toast]);

  const handleNote = useCallback(
    (note: PlayedNote) => {
      const polyphonic = method === "midi";
      const p = pointerRef.current;
      let matchedAt = -1;
      let matchedId: string | null = null;
      for (let q = p; q < Math.min(events.length, p + 4) && matchedAt < 0; q++) {
        for (const n of events[q].notes) {
          if (hitRef.current.has(n.id)) continue;
          const same = polyphonic ? n.midi === note.midi : (n.midi - note.midi) % 12 === 0;
          if (same) {
            matchedAt = q;
            matchedId = n.id;
            break;
          }
        }
      }
      if (matchedAt >= 0 && matchedId) {
        hitRef.current.add(matchedId);
        const ev = events[matchedAt];
        const complete = !polyphonic || ev.notes.every((n) => hitRef.current.has(n.id));
        pointerRef.current = complete ? matchedAt + 1 : matchedAt;
        setLiveStatuses((prev) => markNext({ ...prev, [matchedId!]: "hit" }));
        setLiveMessage({ text: midiToName(note.midi), good: true });
      } else {
        const want = events[p]?.notes.filter((n) => !hitRef.current.has(n.id)) ?? [];
        setLiveMessage({
          text: want.length
            ? `Played ${midiToName(note.midi)}, the music has ${want.map((n) => midiToName(n.midi, n.spelledName)).join(" + ")}`
            : `Played ${midiToName(note.midi)}`,
          good: false,
        });
      }
      if (pointerRef.current >= events.length && !finishTimerRef.current) {
        // Reached the end of the selected passage: wrap up shortly after the last note.
        finishTimerRef.current = window.setTimeout(() => finish(), 1500);
      }
    },
    [events, method, markNext, finish],
  );

  // The input calls through this ref so it always reaches the current handler.
  const noteHandlerRef = useRef(handleNote);
  noteHandlerRef.current = handleNote;

  const start = async () => {
    if (!expected.length) return;
    setResult(null);
    setPhase("starting");
    pointerRef.current = 0;
    hitRef.current = new Set();
    setLiveStatuses(markNext({}));
    setLiveMessage(null);
    const input: PracticeInput = method === "midi" ? new MidiKeyboardInput() : new MicrophoneInput();
    try {
      await input.start({ onNote: (n) => noteHandlerRef.current(n) });
      inputRef.current = input;
      setPhase("listening");
    } catch (e) {
      setPhase("idle");
      setLiveStatuses({});
      const message =
        e instanceof DOMException && e.name === "NotAllowedError"
          ? method === "midi"
            ? "MIDI access was blocked. Allow it in the browser's site settings."
            : "Microphone access was blocked. Allow it in the browser's site settings."
          : e instanceof Error
            ? e.message
            : "Couldn't start listening.";
      toast({ title: "Couldn't start", description: message, variant: "destructive" });
    }
  };

  useEffect(() => {
    if (phase !== "listening" || method !== "microphone") return;
    const id = window.setInterval(() => setMicLevel((inputRef.current as MicrophoneInput | null)?.level ?? 0), 100);
    return () => window.clearInterval(id);
  }, [phase, method]);

  const practiseTroubleSpots = () => {
    if (!result) return;
    const worst = result.troubleMeasures.slice(0, 3).map((t) => t.measure);
    if (!worst.length) return;
    setFromMeasure(Math.max(firstMeasure, Math.min(...worst)));
    setToMeasure(Math.min(lastMeasure, Math.max(...worst)));
    setResult(null);
    setPhase("idle");
  };

  const mistakesByMeasure = useMemo(() => {
    if (!result) return [];
    const map = new Map<number, string[]>();
    for (const r of result.noteResults) {
      if (r.kind === "correct" && (!r.timing || r.timing === "on-time")) continue;
      if (r.kind === "unchecked") continue;
      map.set(r.expected.measure, [...(map.get(r.expected.measure) ?? []), describeResult(r)]);
    }
    for (const e of result.extras) map.set(e.measure, [...(map.get(e.measure) ?? []), `Extra ${midiToName(e.played.midi)}`]);
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [result]);

  // ---- Render ----------------------------------------------------------------
  if (loadError) {
    return (
      <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm">
        <AlertTriangle className="h-4 w-4 mt-0.5 text-destructive" />
        <span>{loadError}</span>
      </div>
    );
  }

  const busy = phase === "listening" || phase === "starting";

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Target className="h-4 w-4" />
            Play it and get feedback
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-[1fr_auto]">
            <div className="space-y-2">
              <Label>How are you playing?</Label>
              <RadioGroup
                value={method}
                onValueChange={(v) => setMethod(v as InputMethod)}
                className="flex flex-wrap gap-4"
                disabled={busy}
              >
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <RadioGroupItem value="midi" disabled={!midiSupported()} />
                  <Keyboard className="h-4 w-4" />
                  Digital piano / MIDI keyboard
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <RadioGroupItem value="microphone" />
                  <Mic className="h-4 w-4" />
                  Microphone
                </label>
              </RadioGroup>
              <p className="text-xs text-muted-foreground">
                {method === "midi"
                  ? midiDevices.length
                    ? `Connected: ${midiDevices.join(", ")}. Every key you press is checked, chords included.`
                    : "Connect your keyboard with a USB cable (works in Chrome and Edge). This is the most accurate option."
                  : "Works with any piano. Play in a quiet room. The microphone hears one note at a time, so in chords only the clearest note is checked."}
              </p>
            </div>
            <div className="space-y-2">
              <Label>Measures</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  className="w-20"
                  min={firstMeasure}
                  max={toMeasure}
                  value={fromMeasure}
                  disabled={busy || !score}
                  onChange={(e) => setFromMeasure(Math.max(firstMeasure, Math.min(Number(e.target.value) || firstMeasure, toMeasure)))}
                  aria-label="From measure"
                />
                <span className="text-sm text-muted-foreground">to</span>
                <Input
                  type="number"
                  className="w-20"
                  min={fromMeasure}
                  max={lastMeasure}
                  value={toMeasure}
                  disabled={busy || !score}
                  onChange={(e) => setToMeasure(Math.min(lastMeasure, Math.max(Number(e.target.value) || lastMeasure, fromMeasure)))}
                  aria-label="To measure"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {busy ? (
              <Button onClick={finish} variant="destructive" disabled={phase === "starting"}>
                <Square className="h-4 w-4 mr-2" />
                Stop and get feedback
              </Button>
            ) : (
              <Button onClick={start} disabled={!score || !expected.length}>
                {result ? <RotateCcw className="h-4 w-4 mr-2" /> : <Play className="h-4 w-4 mr-2" />}
                {result ? "Try again" : "Start playing"}
              </Button>
            )}
            {phase === "listening" && (
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
                </span>
                Listening. Play from measure {fromMeasure} at your own speed; blue notes are next.
              </span>
            )}
            {phase === "listening" && method === "microphone" && (
              <div className="h-2 w-24 rounded bg-muted overflow-hidden" aria-label="Microphone level">
                <div className="h-full bg-green-500 transition-all" style={{ width: `${Math.round(micLevel * 100)}%` }} />
              </div>
            )}
            {saving && (
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" /> Saving for your teacher…
              </span>
            )}
          </div>

          {liveMessage && phase === "listening" && (
            <p className={`text-sm font-medium ${liveMessage.good ? "text-green-700" : "text-red-700"}`}>{liveMessage.text}</p>
          )}
        </CardContent>
      </Card>

      {result && <ResultsPanel result={result} mistakesByMeasure={mistakesByMeasure} onPractiseTroubleSpots={practiseTroubleSpots} scoreTempo={score?.tempoBpm} />}

      <div>
        {(phase === "done" || Object.keys(outsideStatuses).length > 0) && (
          <div className="mb-2 flex flex-wrap gap-3 text-xs">
            {phase === "done" &&
              LEGEND.map((l) => (
                <span key={l.status} className="flex items-center gap-1">
                  <span className="inline-block h-3 w-3 rounded-full" style={{ background: NOTE_COLORS[l.status] }} />
                  {l.label}
                </span>
              ))}
          </div>
        )}
        {format === "midi" ? (
          score ? <PianoRoll score={score} statuses={statuses} /> : <LoadingScore />
        ) : xmlSource ? (
          <>
            {!score && <LoadingScore />}
            <OsmdScore source={xmlSource} statuses={statuses} onLoaded={setScore} onError={setLoadError} />
          </>
        ) : (
          <LoadingScore />
        )}
      </div>
    </div>
  );
};

const LoadingScore = () => (
  <div className="flex items-center gap-2 py-12 justify-center text-muted-foreground">
    <Loader2 className="h-4 w-4 animate-spin" /> Loading the score…
  </div>
);

interface ResultsPanelProps {
  result: AttemptResult;
  mistakesByMeasure: [number, string[]][];
  onPractiseTroubleSpots: () => void;
  scoreTempo?: number;
}

const severityStyle = {
  high: "border-l-red-500",
  medium: "border-l-amber-500",
  low: "border-l-slate-300",
} as const;

const ResultsPanel = ({ result, mistakesByMeasure, onPractiseTroubleSpots, scoreTempo }: ResultsPanelProps) => {
  const { totals } = result;
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">How it went</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Notes right" value={`${result.accuracy}%`} sub={`${totals.correct} of ${totals.expected}`} />
          <Stat label="Wrong / missed" value={`${totals.wrong} / ${totals.missed}`} sub={totals.extra ? `${totals.extra} extra` : "no extra notes"} />
          <Stat label="In time" value={result.timingScore === null ? "–" : `${result.timingScore}%`} sub="against your own beat" />
          <Stat
            label="Your tempo"
            value={result.playedTempoBpm ? `${result.playedTempoBpm}` : "–"}
            sub={scoreTempo ? `score asks for ${Math.round(scoreTempo)}` : "beats per minute"}
          />
        </div>

        {result.insights.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium">What to work on</h4>
            {result.insights.map((i) => (
              <div key={i.id} className={`rounded-md border border-l-4 ${severityStyle[i.severity]} p-3`}>
                <p className="font-medium text-sm">{i.title}</p>
                <p className="text-sm text-muted-foreground">{i.detail}</p>
              </div>
            ))}
          </div>
        )}

        {result.troubleMeasures.some((t) => t.problems >= 2) && (
          <Button variant="outline" size="sm" onClick={onPractiseTroubleSpots}>
            <Target className="h-3 w-3 mr-2" />
            Practise just the trouble spots
          </Button>
        )}

        {mistakesByMeasure.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer font-medium">Every mistake, measure by measure</summary>
            <div className="mt-2 space-y-1">
              {mistakesByMeasure.map(([measure, items]) => (
                <div key={measure} className="flex gap-2">
                  <Badge variant="outline" className="shrink-0">
                    m. {measure}
                  </Badge>
                  <span className="text-muted-foreground">{items.join(" · ")}</span>
                </div>
              ))}
            </div>
          </details>
        )}
      </CardContent>
    </Card>
  );
};

const Stat = ({ label, value, sub }: { label: string; value: string; sub: string }) => (
  <div className="rounded-md border p-3">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="text-2xl font-semibold">{value}</p>
    <p className="text-xs text-muted-foreground">{sub}</p>
  </div>
);
