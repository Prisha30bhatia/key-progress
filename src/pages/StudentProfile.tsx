import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { 
  Music, 
  ArrowLeft, 
  User, 
  Clock, 
  Calendar as CalendarIcon, 
  Play,
  TrendingUp,
  Award
} from "lucide-react";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns";

interface StudentProfile {
  user_id: string;
  full_name: string | null;
  email: string;
}

interface PracticeSession {
  id: string;
  title: string;
  description: string | null;
  uploaded_at: string;
  duration: number | null;
  feedback: string | null;
  teacher_feedback_at: string | null;
}

interface ClassInfo {
  id: string;
  class_name: string;
}

export const StudentProfile = () => {
  const { classId, studentId } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [classInfo, setClassInfo] = useState<ClassInfo | null>(null);
  const [practiceSessions, setPracticeSessions] = useState<PracticeSession[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (classId && studentId) {
      loadStudentData();
    }
  }, [classId, studentId]);

  const loadStudentData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }

      // Load class information
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .select('id, class_name')
        .eq('id', classId)
        .eq('teacher_id', user.id)
        .single();

      if (classError) throw classError;
      setClassInfo(classData);

      // Load student profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .eq('user_id', studentId)
        .maybeSingle();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Load practice sessions
      const { data: sessionsData, error: sessionsError } = await supabase
        .from('practice_sessions')
        .select('*')
        .eq('class_id', classId)
        .eq('student_id', studentId)
        .order('uploaded_at', { ascending: false });

      if (sessionsError) throw sessionsError;
      setPracticeSessions(sessionsData || []);

    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getWeeklyStats = () => {
    const now = new Date();
    const weekStart = startOfWeek(now);
    const weekEnd = endOfWeek(now);
    
    const thisWeekSessions = practiceSessions.filter(session => {
      const sessionDate = new Date(session.uploaded_at);
      return sessionDate >= weekStart && sessionDate <= weekEnd;
    });

    const totalMinutes = thisWeekSessions.reduce((total, session) => {
      return total + (session.duration || 0);
    }, 0);

    return {
      sessionsCount: thisWeekSessions.length,
      totalMinutes: Math.round(totalMinutes / 60), // Convert seconds to minutes
      sessions: thisWeekSessions
    };
  };

  const getMonthlyStats = () => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    
    const thisMonthSessions = practiceSessions.filter(session => {
      const sessionDate = new Date(session.uploaded_at);
      return sessionDate >= monthStart && sessionDate <= monthEnd;
    });

    const totalMinutes = thisMonthSessions.reduce((total, session) => {
      return total + (session.duration || 0);
    }, 0);

    return {
      sessionsCount: thisMonthSessions.length,
      totalMinutes: Math.round(totalMinutes / 60),
      averagePerWeek: Math.round(thisMonthSessions.length / 4)
    };
  };

  const getSessionsForDate = (date: Date) => {
    return practiceSessions.filter(session => {
      const sessionDate = new Date(session.uploaded_at);
      return sessionDate.toDateString() === date.toDateString();
    });
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "N/A";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background flex items-center justify-center">
        <div className="text-center">
          <Music className="h-12 w-12 text-music-primary mx-auto mb-4 animate-pulse" />
          <p>Loading student profile...</p>
        </div>
      </div>
    );
  }

  if (!profile || !classInfo) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background flex items-center justify-center">
        <div className="text-center">
          <p>Student not found</p>
          <Button onClick={() => navigate(`/view-students/${classId}`)} className="mt-4">
            Back to Students
          </Button>
        </div>
      </div>
    );
  }

  const weeklyStats = getWeeklyStats();
  const monthlyStats = getMonthlyStats();
  const selectedDateSessions = getSessionsForDate(selectedDate);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background">
      <header className="border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Music className="h-8 w-8 text-music-primary" />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-music-primary to-music-secondary bg-clip-text text-transparent">
              Zenshin Practice
            </h1>
          </div>
          <Button 
            onClick={() => navigate(`/view-students/${classId}`)} 
            variant="ghost" 
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Students
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <User className="h-8 w-8 text-music-primary" />
            <h2 className="text-3xl font-bold">{profile.full_name || 'Student Profile'}</h2>
          </div>
          <p className="text-muted-foreground">
            {classInfo.class_name} • {profile.email}
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="h-4 w-4" />
                This Week
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="text-2xl font-bold">{weeklyStats.sessionsCount}</div>
                <p className="text-xs text-muted-foreground">
                  Practice sessions • {weeklyStats.totalMinutes} minutes
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                This Month
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="text-2xl font-bold">{monthlyStats.sessionsCount}</div>
                <p className="text-xs text-muted-foreground">
                  Practice sessions • {monthlyStats.totalMinutes} minutes
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Award className="h-4 w-4" />
                Total Sessions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="text-2xl font-bold">{practiceSessions.length}</div>
                <p className="text-xs text-muted-foreground">
                  All time practice sessions
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="calendar" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="calendar">Calendar View</TabsTrigger>
            <TabsTrigger value="sessions">Recent Sessions</TabsTrigger>
            <TabsTrigger value="progress">Progress</TabsTrigger>
          </TabsList>

          <TabsContent value="calendar" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarIcon className="h-5 w-5" />
                    Practice Calendar
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    className="rounded-md border"
                    modifiers={{
                      hasSession: (date) => getSessionsForDate(date).length > 0
                    }}
                    modifiersStyles={{
                      hasSession: { 
                        backgroundColor: 'hsl(var(--music-primary))', 
                        color: 'hsl(var(--background))' 
                      }
                    }}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>
                    Sessions on {format(selectedDate, 'PPP')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedDateSessions.length === 0 ? (
                    <p className="text-muted-foreground">No practice sessions on this date.</p>
                  ) : (
                    <div className="space-y-3">
                      {selectedDateSessions.map((session) => (
                        <div key={session.id} className="border rounded-lg p-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-medium">{session.title}</h4>
                              {session.description && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  {session.description}
                                </p>
                              )}
                            </div>
                            <Badge variant="secondary">
                              {formatDuration(session.duration)}
                            </Badge>
                          </div>
                          {session.feedback && (
                            <div className="mt-2 p-2 bg-secondary rounded text-sm">
                              <strong>Teacher Feedback:</strong> {session.feedback}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="sessions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Play className="h-5 w-5" />
                  Recent Practice Sessions
                </CardTitle>
              </CardHeader>
              <CardContent>
                {practiceSessions.length === 0 ? (
                  <p className="text-muted-foreground">No practice sessions recorded yet.</p>
                ) : (
                  <div className="space-y-4">
                    {practiceSessions.slice(0, 10).map((session) => (
                      <div key={session.id} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-medium">{session.title}</h4>
                            <p className="text-sm text-muted-foreground">
                              {format(new Date(session.uploaded_at), 'PPp')}
                            </p>
                          </div>
                          <div className="text-right">
                            <Badge variant="secondary">
                              {formatDuration(session.duration)}
                            </Badge>
                            {session.feedback && (
                              <Badge variant="outline" className="ml-2">
                                Feedback
                              </Badge>
                            )}
                          </div>
                        </div>
                        {session.description && (
                          <p className="text-sm text-muted-foreground mb-2">
                            {session.description}
                          </p>
                        )}
                        {session.feedback && (
                          <div className="mt-3 p-3 bg-secondary rounded text-sm">
                            <strong>Teacher Feedback:</strong> {session.feedback}
                            {session.teacher_feedback_at && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {format(new Date(session.teacher_feedback_at), 'PPp')}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="progress" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Weekly Progress</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Sessions This Week</span>
                      <span>{weeklyStats.sessionsCount}/7</span>
                    </div>
                    <Progress value={(weeklyStats.sessionsCount / 7) * 100} />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Practice Minutes</span>
                      <span>{weeklyStats.totalMinutes}/210</span>
                    </div>
                    <Progress value={(weeklyStats.totalMinutes / 210) * 100} />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Monthly Overview</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm">Total Sessions</span>
                      <span className="font-medium">{monthlyStats.sessionsCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Total Minutes</span>
                      <span className="font-medium">{monthlyStats.totalMinutes}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Average per Week</span>
                      <span className="font-medium">{monthlyStats.averagePerWeek}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};