import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useParams } from "react-router-dom";
import { Music, ArrowLeft, User, Play, Clock, FileAudio, BookOpen, CheckCircle, MessageCircle, CalendarIcon } from "lucide-react";
import { format, isSameDay } from "date-fns";

interface Class {
  id: string;
  class_name: string;
  class_code: string;
  teacher_id: string;
}

interface TeacherProfile {
  full_name: string;
  email: string;
}

interface PracticeSession {
  id: string;
  title: string;
  description: string;
  file_url: string;
  file_name: string;
  uploaded_at: string;
  feedback: string;
}

interface Assignment {
  id: string;
  piece_title: string;
  piece_composer: string;
  piece_description: string;
  difficulty_level: string;
  due_date: string;
  assigned_at: string;
  completed_at: string | null;
  notes: string;
}

interface Lesson {
  id: string;
  title: string;
  scheduled_at: string;
  duration_minutes: number | null;
}

export const ClassView = () => {
  const { classId } = useParams();
  const [classData, setClassData] = useState<Class | null>(null);
  const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [practiceSessions, setPracticeSessions] = useState<PracticeSession[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (classId) {
      loadClassData();
      loadAssignments();
      loadPracticeSessions();
      loadLessons();
    }
  }, [classId]);

  const loadClassData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }

      // Get class data
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .select('*')
        .eq('id', classId)
        .single();

      if (classError) throw classError;

      setClassData(classData);

      // Get teacher profile - try to fetch it
      // Students can see teacher profiles via RLS policy
      // Teachers can see their own profile via their own RLS policy
      const { data: teacherData, error: teacherError } = await supabase
        .from('profiles')
        .select('full_name, email')
        .eq('user_id', classData.teacher_id)
        .maybeSingle();

      console.log('Teacher profile query result:', { teacherData, teacherError, teacherId: classData.teacher_id });

      // Set teacher profile or fallback
      setTeacherProfile(teacherData || {
        full_name: 'Teacher',
        email: 'Email not available'
      });

      // Don't throw error if teacher profile doesn't exist
      if (teacherError && teacherError.code !== 'PGRST116') {
        throw teacherError;
      }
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

  const loadAssignments = async () => {
    try {
      const { data, error } = await supabase
        .from('assignments')
        .select('*')
        .eq('class_id', classId)
        .order('assigned_at', { ascending: false });

      if (error) throw error;

      setAssignments(data || []);
    } catch (error: any) {
      toast({
        title: "Error loading assignments",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const markAssignmentComplete = async (assignmentId: string) => {
    try {
      const { error } = await supabase
        .from('assignments')
        .update({ completed_at: new Date().toISOString() })
        .eq('id', assignmentId);

      if (error) throw error;

      toast({
        title: "Assignment marked complete",
        description: "Great job finishing this piece!",
      });

      loadAssignments();
    } catch (error: any) {
      toast({
        title: "Error updating assignment",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const loadPracticeSessions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('practice_sessions')
        .select('*')
        .eq('class_id', classId)
        .eq('student_id', user.id)
        .order('uploaded_at', { ascending: false });

      if (error) throw error;

      setPracticeSessions(data || []);
    } catch (error: any) {
      toast({
        title: "Error loading practice sessions",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const loadLessons = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('lessons')
        .select('*')
        .eq('class_id', classId)
        .or(`student_id.eq.${user.id},student_id.is.null`)
        .order('scheduled_at', { ascending: true });

      if (error) throw error;

      setLessons(data || []);
    } catch (error: any) {
      toast({
        title: "Error loading lessons",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  // Get dates that have lessons or practice sessions
  const getDatesWithEvents = () => {
    const lessonDates = lessons.map(l => new Date(l.scheduled_at));
    const practiceDates = practiceSessions.map(p => new Date(p.uploaded_at));
    return { lessonDates, practiceDates };
  };

  const { lessonDates, practiceDates } = getDatesWithEvents();

  // Get events for the selected date
  const selectedDateLessons = lessons.filter(l => 
    isSameDay(new Date(l.scheduled_at), selectedDate)
  );
  const selectedDatePractice = practiceSessions.filter(p => 
    isSameDay(new Date(p.uploaded_at), selectedDate)
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background flex items-center justify-center">
        <div className="text-center">
          <Music className="h-12 w-12 text-music-primary mx-auto mb-4 animate-pulse" />
          <p>Loading class...</p>
        </div>
      </div>
    );
  }

  if (!classData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background flex items-center justify-center">
        <div className="text-center">
          <p>Class not found</p>
          <Button onClick={() => navigate('/student-dashboard')} className="mt-4">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background">
      <header className="border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => navigate('/student-dashboard')}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-2">
              <Music className="h-8 w-8 text-music-primary" />
              <h1 className="text-2xl font-bold bg-gradient-to-r from-music-primary to-music-secondary bg-clip-text text-transparent">
                {classData.class_name}
              </h1>
              <Badge variant="outline">{classData.class_code}</Badge>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Teacher Info */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Your Teacher
                </CardTitle>
              </CardHeader>
              <CardContent>
                {teacherProfile ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <p className="font-semibold">{teacherProfile.full_name}</p>
                      <p className="text-muted-foreground">{teacherProfile.email}</p>
                    </div>
                    <Button 
                      onClick={() => navigate(`/messages/${classId}/${classData.teacher_id}`)}
                      className="w-full"
                      variant="outline"
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Message {teacherProfile.full_name}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <p className="font-semibold">Teacher</p>
                      <p className="text-muted-foreground">Profile not available</p>
                    </div>
                    <Button 
                      onClick={() => navigate(`/messages/${classId}/${classData.teacher_id}`)}
                      className="w-full"
                      variant="outline"
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Message Teacher
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Calendar Section */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarIcon className="h-5 w-5" />
                  Practice & Lessons Calendar
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Calendar */}
                  <div className="flex justify-center">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={(date) => date && setSelectedDate(date)}
                      className="rounded-md border"
                      modifiers={{
                        hasLesson: lessonDates,
                        hasPractice: practiceDates
                      }}
                      modifiersStyles={{
                        hasLesson: {
                          position: 'relative'
                        },
                        hasPractice: {
                          position: 'relative'
                        }
                      }}
                      components={{
                        DayContent: ({ date }) => {
                          const hasLesson = lessonDates.some(d => isSameDay(d, date));
                          const hasPractice = practiceDates.some(d => isSameDay(d, date));
                          return (
                            <div className="relative w-full h-full flex items-center justify-center">
                              {date.getDate()}
                              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex gap-0.5">
                                {hasLesson && (
                                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                                )}
                                {hasPractice && (
                                  <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                                )}
                              </div>
                            </div>
                          );
                        }
                      }}
                    />
                  </div>

                  {/* Selected Date Events */}
                  <div className="space-y-4">
                    <h4 className="font-medium text-sm text-muted-foreground">
                      {format(selectedDate, 'MMMM d, yyyy')}
                    </h4>
                    
                    {selectedDateLessons.length === 0 && selectedDatePractice.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No events on this day</p>
                    ) : (
                      <div className="space-y-3">
                        {selectedDateLessons.map(lesson => (
                          <div key={lesson.id} className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
                            <div className="flex items-center gap-2">
                              <CalendarIcon className="h-4 w-4 text-blue-600" />
                              <span className="font-medium text-sm">{lesson.title}</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              {format(new Date(lesson.scheduled_at), 'h:mm a')}
                              {lesson.duration_minutes && ` • ${lesson.duration_minutes} min`}
                            </p>
                          </div>
                        ))}
                        {selectedDatePractice.map(session => (
                          <div key={session.id} className="p-3 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
                            <div className="flex items-center gap-2">
                              <FileAudio className="h-4 w-4 text-green-600" />
                              <span className="font-medium text-sm">{session.title}</span>
                            </div>
                            {session.description && (
                              <p className="text-xs text-muted-foreground mt-1">{session.description}</p>
                            )}
                            {session.feedback && (
                              <div className="mt-2 p-2 bg-muted rounded text-xs">
                                <span className="font-medium">Feedback: </span>
                                {session.feedback}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Legend */}
                    <div className="pt-4 border-t flex gap-4 text-xs">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                        <span>Lesson</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-green-500" />
                        <span>Practice</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Assigned Pieces */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Assigned Pieces
                </CardTitle>
              </CardHeader>
              <CardContent>
                {assignments.length === 0 ? (
                  <div className="text-center py-8">
                    <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No pieces assigned yet</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {assignments.map((assignment) => (
                      <Card key={assignment.id} className="border-l-4 border-l-music-accent">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="font-semibold">{assignment.piece_title}</h3>
                                {assignment.difficulty_level && (
                                  <Badge 
                                    variant="secondary"
                                    className={
                                      assignment.difficulty_level === 'Beginner' ? 'bg-green-100 text-green-800' :
                                      assignment.difficulty_level === 'Intermediate' ? 'bg-yellow-100 text-yellow-800' :
                                      'bg-red-100 text-red-800'
                                    }
                                  >
                                    {assignment.difficulty_level}
                                  </Badge>
                                )}
                                {assignment.completed_at && (
                                  <Badge variant="outline" className="text-green-600 border-green-600">
                                    <CheckCircle className="h-3 w-3 mr-1" />
                                    Completed
                                  </Badge>
                                )}
                              </div>
                              {assignment.piece_composer && (
                                <p className="text-sm text-muted-foreground">by {assignment.piece_composer}</p>
                              )}
                              {assignment.piece_description && (
                                <p className="text-sm mt-1">{assignment.piece_description}</p>
                              )}
                              <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                                <span>Assigned: {new Date(assignment.assigned_at).toLocaleDateString()}</span>
                                {assignment.due_date && (
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    Due: {new Date(assignment.due_date).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                              {assignment.notes && (
                                <div className="mt-2 p-2 bg-muted rounded text-sm">
                                  <span className="font-medium">Teacher Notes: </span>
                                  {assignment.notes}
                                </div>
                              )}
                            </div>
                            {!assignment.completed_at && (
                              <Button 
                                size="sm" 
                                variant="outline" 
                                onClick={() => navigate(`/assignment/${assignment.id}`)}
                                className="ml-4"
                              >
                                <CheckCircle className="h-3 w-3 mr-1" />
                                View Assignment
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Practice Sessions */}
            <Card>
              <CardHeader>
                <CardTitle>Your Practice Sessions</CardTitle>
              </CardHeader>
              <CardContent>
                {practiceSessions.length === 0 ? (
                  <div className="text-center py-8">
                    <FileAudio className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No practice sessions uploaded yet</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {practiceSessions.map((session) => (
                      <Card key={session.id} className="border-l-4 border-l-music-primary">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold">{session.title}</h3>
                              {session.description && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  {session.description}
                                </p>
                              )}
                              <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {new Date(session.uploaded_at).toLocaleDateString()}
                                </span>
                                <span>{session.file_name}</span>
                              </div>
                              {session.feedback && (
                                <div className="mt-3 p-3 bg-muted rounded-lg">
                                  <p className="text-sm font-medium text-music-primary">Teacher Feedback:</p>
                                  <p className="text-sm mt-1">{session.feedback}</p>
                                </div>
                              )}
                            </div>
                            <Button size="sm" variant="outline" className="ml-4">
                              <Play className="h-3 w-3" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};
