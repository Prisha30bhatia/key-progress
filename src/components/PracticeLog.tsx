import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { FileAudio, Clock, Music } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

interface PracticeLogProps {
  classIds?: string[];
  studentId?: string;
}

interface PracticeSession {
  id: string;
  title: string;
  duration: number | null;
  uploaded_at: string;
}

interface PracticeSummary {
  totalSessions: number;
  totalMinutes: number;
  mostPracticedPiece: string | null;
  mostPracticedMinutes: number;
  recentSessions: PracticeSession[];
}

export const PracticeLog = ({ classIds, studentId }: PracticeLogProps) => {
  const [summary, setSummary] = useState<PracticeSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPracticeSummary();
  }, [classIds, studentId]);

  const loadPracticeSummary = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("practice_sessions")
        .select("id, title, duration, uploaded_at")
        .order("uploaded_at", { ascending: false });

      if (studentId) {
        query = query.eq("student_id", studentId);
      }

      if (classIds && classIds.length > 0) {
        query = query.in("class_id", classIds);
      }

      const { data: sessions, error } = await query.limit(50);

      if (error) throw error;

      if (!sessions || sessions.length === 0) {
        setSummary({
          totalSessions: 0,
          totalMinutes: 0,
          mostPracticedPiece: null,
          mostPracticedMinutes: 0,
          recentSessions: [],
        });
        return;
      }

      // Calculate totals
      const totalSessions = sessions.length;
      const totalMinutes = sessions.reduce((sum, s) => sum + Math.round((s.duration || 0) / 60), 0);

      // Find most practiced piece
      const pieceMap = new Map<string, number>();
      sessions.forEach((s) => {
        const current = pieceMap.get(s.title) || 0;
        pieceMap.set(s.title, current + Math.round((s.duration || 0) / 60));
      });

      let mostPracticedPiece: string | null = null;
      let mostPracticedMinutes = 0;
      pieceMap.forEach((minutes, title) => {
        if (minutes > mostPracticedMinutes) {
          mostPracticedMinutes = minutes;
          mostPracticedPiece = title;
        }
      });

      setSummary({
        totalSessions,
        totalMinutes,
        mostPracticedPiece,
        mostPracticedMinutes,
        recentSessions: sessions.slice(0, 5),
      });
    } catch (error) {
      console.error("Error loading practice summary:", error);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "0 min";
    const minutes = Math.round(seconds / 60);
    return `${minutes} min`;
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <FileAudio className="h-5 w-5" />
          Practice Log
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : !summary || summary.totalSessions === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Music className="h-10 w-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No practice sessions yet</p>
            <p className="text-xs mt-1">Start practicing to see your summary!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Summary Text */}
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <p className="text-sm">
                You've completed <span className="font-semibold text-primary">{summary.totalSessions} practice {summary.totalSessions === 1 ? 'session' : 'sessions'}</span> for a total of <span className="font-semibold text-primary">{summary.totalMinutes} minutes</span>.
              </p>
              {summary.mostPracticedPiece && (
                <p className="text-sm text-muted-foreground">
                  You spent the most time on <span className="font-medium text-foreground">"{summary.mostPracticedPiece}"</span> ({summary.mostPracticedMinutes} min).
                </p>
              )}
            </div>

            {/* Recent Sessions */}
            <div>
              <h4 className="text-sm font-medium mb-2 text-muted-foreground">Recent Sessions</h4>
              <ScrollArea className="h-[140px]">
                <div className="space-y-2">
                  {summary.recentSessions.map((session) => (
                    <div
                      key={session.id}
                      className="flex items-center justify-between p-2 bg-background rounded border text-sm"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{session.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(session.uploaded_at), { addSuffix: true })}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground ml-2">
                        <Clock className="h-3 w-3" />
                        <span className="text-xs">{formatDuration(session.duration)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
