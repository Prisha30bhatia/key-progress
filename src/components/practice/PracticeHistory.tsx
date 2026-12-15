import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { History } from "lucide-react";

interface Attempt {
  id: string;
  student_id: string;
  created_at: string;
  accuracy: number;
  timing_score: number | null;
  tempo_bpm: number | null;
  measure_start: number | null;
  measure_end: number | null;
  wrong_notes: number;
  missed_notes: number;
  input_method: string;
  feedback: { insights?: { title: string; detail: string }[] } | null;
}

interface PracticeHistoryProps {
  assignmentId: string;
  /** Teachers see every student's attempts with their names. */
  showStudentNames: boolean;
  refreshKey: number;
}

/** Past practice attempts on one assignment: the student's own, or the whole class's for a teacher. */
export const PracticeHistory = ({ assignmentId, showStudentNames, refreshKey }: PracticeHistoryProps) => {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("practice_attempts")
        .select("id, student_id, created_at, accuracy, timing_score, tempo_bpm, measure_start, measure_end, wrong_notes, missed_notes, input_method, feedback")
        .eq("assignment_id", assignmentId)
        .order("created_at", { ascending: false })
        .limit(20);
      if (cancelled) return;
      if (error) {
        console.error("Loading practice history failed", error);
        setUnavailable(true);
        return;
      }
      const rows = (data ?? []) as unknown as Attempt[];
      setAttempts(rows);
      if (showStudentNames && rows.length) {
        const ids = [...new Set(rows.map((r) => r.student_id))];
        const { data: profiles } = await supabase.from("profiles").select("user_id, full_name, email").in("user_id", ids);
        if (!cancelled)
          setNames(Object.fromEntries((profiles ?? []).map((p) => [p.user_id, p.full_name || p.email])));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [assignmentId, showStudentNames, refreshKey]);

  if (unavailable) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <History className="h-4 w-4" />
          {showStudentNames ? "Students' practice" : "Your practice"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {attempts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {showStudentNames ? "No one has played this piece through the practice screen yet." : "Play the piece to see your results here."}
          </p>
        ) : (
          <ul className="space-y-3">
            {attempts.map((a) => {
              const top = a.feedback?.insights?.[0];
              return (
                <li key={a.id} className="text-sm border-b pb-2 last:border-0">
                  <div className="flex justify-between gap-2">
                    <span className="font-medium">
                      {showStudentNames ? names[a.student_id] ?? "Student" : new Date(a.created_at).toLocaleDateString()}
                    </span>
                    <span className="font-semibold">{Math.round(Number(a.accuracy))}%</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {showStudentNames && `${new Date(a.created_at).toLocaleDateString()} · `}
                    m. {a.measure_start}–{a.measure_end} · {a.wrong_notes} wrong, {a.missed_notes} missed
                    {a.timing_score !== null && ` · ${Math.round(Number(a.timing_score))}% in time`}
                    {a.tempo_bpm && ` · ${Math.round(Number(a.tempo_bpm))} bpm`}
                  </p>
                  {top && <p className="text-xs mt-1">{top.title}</p>}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
