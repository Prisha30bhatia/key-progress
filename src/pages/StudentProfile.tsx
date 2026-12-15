import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { SHEET_MUSIC_ACCEPT } from "@/lib/practice/scoreLoaders";
import { 
  Music, 
  ArrowLeft, 
  User, 
  Clock, 
  Calendar as CalendarIcon, 
  Play,
  TrendingUp,
  Award,
  BookOpen,
  Plus,
  Edit,
  CheckCircle,
  AlertCircle,
  Camera,
  Upload,
  FileText,
  Download,
  Save,
  X,
  Trash2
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

interface Assignment {
  id: string;
  piece_title: string;
  piece_composer: string | null;
  piece_description: string | null;
  notes: string | null;
  difficulty_level: string | null;
  due_date: string | null;
  assigned_at: string;
  completed_at: string | null;
  student_id: string | null;
  sheet_music_url: string | null;
  sheet_music_filename: string | null;
}

interface AssignmentFile {
  id: string;
  assignment_id: string;
  filename: string;
  file_url: string;
  uploaded_at: string;
  uploaded_by: string;
}

interface Lesson {
  id: string;
  title: string;
  description: string | null;
  scheduled_at: string;
  duration_minutes: number | null;
  event_type: string;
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
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [assignmentFiles, setAssignmentFiles] = useState<AssignmentFile[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(true);
  const [showAssignmentDialog, setShowAssignmentDialog] = useState(false);
  const [showLessonDialog, setShowLessonDialog] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<string | null>(null);
  const [editData, setEditData] = useState<Assignment | null>(null);
  const [updating, setUpdating] = useState(false);
  const [editUploadedFile, setEditUploadedFile] = useState<File | null>(null);
  const [newAssignment, setNewAssignment] = useState({
    piece_title: '',
    piece_composer: '',
    piece_description: '',
    notes: '',
    difficulty_level: '',
    due_date: ''
  });
  const [newLesson, setNewLesson] = useState({
    title: '',
    description: '',
    scheduled_date: '',
    scheduled_time: '',
    duration_minutes: '30',
    event_type: 'lesson'
  });
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (classId && studentId) {
      loadStudentData();
    }
    // Check if user is on mobile device
    setIsMobile(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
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

      // Load assignments for this student (both individual and class-wide)
      const { data: assignmentsData, error: assignmentsError } = await supabase
        .from('assignments')
        .select('*')
        .eq('class_id', classId)
        .or(`student_id.eq.${studentId},student_id.is.null`)
        .order('assigned_at', { ascending: false });

      if (assignmentsError) throw assignmentsError;
      setAssignments(assignmentsData || []);

      // Load assignment files
      if (assignmentsData && assignmentsData.length > 0) {
        const assignmentIds = assignmentsData.map(a => a.id);
        const { data: filesData, error: filesError } = await supabase
          .from('assignment_files')
          .select('*')
          .in('assignment_id', assignmentIds)
          .order('uploaded_at', { ascending: false });

        if (filesError) throw filesError;
        setAssignmentFiles(filesData || []);
      } else {
        setAssignmentFiles([]);
      }

      // Load lessons for this student
      const { data: lessonsData, error: lessonsError } = await supabase
        .from('lessons')
        .select('*')
        .eq('class_id', classId)
        .or(`student_id.eq.${studentId},student_id.is.null`)
        .order('scheduled_at', { ascending: true });

      if (lessonsError) throw lessonsError;
      setLessons(lessonsData || []);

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

  const handleFileUpload = async (file: File) => {
    try {
      setUploading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Generate unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      // Upload file to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('sheet-music')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('sheet-music')
        .getPublicUrl(fileName);

      return { url: publicUrl, filename: file.name };
    } catch (error: any) {
      toast({
        title: "Upload Error",
        description: error.message,
        variant: "destructive",
      });
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleCameraCapture = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment'; // Use rear camera
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        setUploadedFile(file);
      }
    };
    input.click();
  };

  const handleEditCameraCapture = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        setEditUploadedFile(file);
      }
    };
    input.click();
  };

  const handleFileSelect = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = SHEET_MUSIC_ACCEPT;
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        setUploadedFile(file);
      }
    };
    input.click();
  };

  const handleEditFileSelect = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = SHEET_MUSIC_ACCEPT;
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        setEditUploadedFile(file);
      }
    };
    input.click();
  };

  const handleCreateAssignment = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let fileData = null;
      if (uploadedFile) {
        fileData = await handleFileUpload(uploadedFile);
        if (!fileData) return; // Upload failed
      }

      // Prepare assignment data, ensuring empty strings are converted to null
      const assignmentData = {
        ...newAssignment,
        teacher_id: user.id,
        class_id: classId,
        student_id: studentId,
        due_date: newAssignment.due_date || null,
        difficulty_level: newAssignment.difficulty_level || null, // Convert empty string to null
        piece_composer: newAssignment.piece_composer || null,
        piece_description: newAssignment.piece_description || null,
        notes: newAssignment.notes || null,
        sheet_music_url: fileData?.url || null,
        sheet_music_filename: fileData?.filename || null
      };

      console.log('Creating assignment with data:', assignmentData);

      const { error } = await supabase
        .from('assignments')
        .insert(assignmentData);

      if (error) {
        console.error('Assignment creation error:', error);
        throw error;
      }

      toast({
        title: "Success",
        description: "Assignment created successfully",
      });

      setShowAssignmentDialog(false);
      setNewAssignment({
        piece_title: '',
        piece_composer: '',
        piece_description: '',
        notes: '',
        difficulty_level: '',
        due_date: ''
      });
      setUploadedFile(null);

      // Reload assignments
      loadStudentData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const toggleAssignmentCompletion = async (assignmentId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('assignments')
        .update({
          completed_at: currentStatus ? null : new Date().toISOString()
        })
        .eq('id', assignmentId);

      if (error) throw error;

      toast({
        title: "Success",
        description: currentStatus ? "Assignment marked as incomplete" : "Assignment marked as complete",
      });

      // Reload assignments
      loadStudentData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEditAssignment = (assignment: Assignment) => {
    setEditData({ ...assignment });
    setEditingAssignment(assignment.id);
    setEditUploadedFile(null); // Reset uploaded file for edit
  };

  const handleUpdateAssignment = async () => {
    if (!editData) return;

    setUpdating(true);

    try {
      let fileData = null;
      if (editUploadedFile) {
        fileData = await handleFileUpload(editUploadedFile);
        if (!fileData) {
          setUpdating(false);
          return; // Upload failed
        }
      }

      const updateData = {
        piece_title: editData.piece_title.trim(),
        piece_composer: editData.piece_composer?.trim() || null,
        piece_description: editData.piece_description?.trim() || null,
        difficulty_level: editData.difficulty_level || null,
        due_date: editData.due_date || null,
        notes: editData.notes?.trim() || null,
        ...(fileData && {
          sheet_music_url: fileData.url,
          sheet_music_filename: fileData.filename
        })
      };

      const { error } = await supabase
        .from('assignments')
        .update(updateData)
        .eq('id', editData.id);

      if (error) throw error;

      // If there's a new file, add it to assignment_files table
      if (fileData) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { error: fileError } = await supabase
            .from('assignment_files')
            .insert({
              assignment_id: editData.id,
              filename: fileData.filename,
              file_url: fileData.url,
              uploaded_by: user.id
            });

          if (fileError) throw fileError;
        }
      }

      toast({
        title: "Assignment updated",
        description: "The assignment has been saved successfully",
      });

      setEditingAssignment(null);
      setEditData(null);
      setEditUploadedFile(null);
      loadStudentData();
    } catch (error: any) {
      toast({
        title: "Error updating assignment",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingAssignment(null);
    setEditData(null);
    setEditUploadedFile(null);
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      const { error } = await supabase
        .from('assignment_files')
        .delete()
        .eq('id', fileId);

      if (error) throw error;

      toast({
        title: "File deleted",
        description: "The sheet music file has been removed",
      });

      loadStudentData();
    } catch (error: any) {
      toast({
        title: "Error deleting file",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getFilesForAssignment = (assignmentId: string) => {
    return assignmentFiles.filter(file => file.assignment_id === assignmentId);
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

  const getLessonsForDate = (date: Date) => {
    return lessons.filter(lesson => {
      const lessonDate = new Date(lesson.scheduled_at);
      return lessonDate.toDateString() === date.toDateString();
    });
  };

  const handleCreateLesson = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (!newLesson.title || !newLesson.scheduled_date || !newLesson.scheduled_time) {
        toast({
          title: "Error",
          description: "Please fill in all required fields",
          variant: "destructive",
        });
        return;
      }

      const scheduledAt = new Date(`${newLesson.scheduled_date}T${newLesson.scheduled_time}`);

      const { error } = await supabase
        .from('lessons')
        .insert({
          title: newLesson.title,
          description: newLesson.description || null,
          scheduled_at: scheduledAt.toISOString(),
          duration_minutes: parseInt(newLesson.duration_minutes) || 30,
          class_id: classId,
          teacher_id: user.id,
          student_id: studentId,
          event_type: newLesson.event_type
        });

      if (error) throw error;

      const eventLabel = newLesson.event_type === 'lesson' ? 'Lesson' : 
                         newLesson.event_type.charAt(0).toUpperCase() + newLesson.event_type.slice(1);
      toast({
        title: "Success",
        description: `${eventLabel} scheduled successfully`,
      });

      setShowLessonDialog(false);
      setNewLesson({
        title: '',
        description: '',
        scheduled_date: '',
        scheduled_time: '',
        duration_minutes: '30',
        event_type: 'lesson'
      });

      loadStudentData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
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
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="calendar">Calendar View</TabsTrigger>
            <TabsTrigger value="assignments">Assignments</TabsTrigger>
            <TabsTrigger value="sessions">Recent Sessions</TabsTrigger>
            <TabsTrigger value="progress">Progress</TabsTrigger>
          </TabsList>

          <TabsContent value="calendar" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <CalendarIcon className="h-5 w-5" />
                    Practice Calendar
                  </CardTitle>
                  <Dialog open={showLessonDialog} onOpenChange={setShowLessonDialog}>
                    <DialogTrigger asChild>
                      <Button size="sm" className="gap-2">
                        <Plus className="h-4 w-4" />
                        Schedule Event
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                      <DialogHeader>
                        <DialogTitle>Schedule an Event</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="event-type">Event Type *</Label>
                          <Select
                            value={newLesson.event_type}
                            onValueChange={(value) => setNewLesson({ ...newLesson, event_type: value })}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="lesson">Lesson</SelectItem>
                              <SelectItem value="recital">Recital</SelectItem>
                              <SelectItem value="performance">Performance</SelectItem>
                              <SelectItem value="masterclass">Masterclass</SelectItem>
                              <SelectItem value="workshop">Workshop</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="lesson-title">Title *</Label>
                          <Input
                            id="lesson-title"
                            value={newLesson.title}
                            onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })}
                            placeholder={newLesson.event_type === 'recital' ? 'e.g., Spring Recital' : 'e.g., Piano Lesson'}
                          />
                        </div>
                        <div>
                          <Label htmlFor="lesson-description">Description</Label>
                          <Textarea
                            id="lesson-description"
                            value={newLesson.description}
                            onChange={(e) => setNewLesson({ ...newLesson, description: e.target.value })}
                            placeholder="What will be covered?"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="lesson-date">Date *</Label>
                            <Input
                              id="lesson-date"
                              type="date"
                              value={newLesson.scheduled_date}
                              onChange={(e) => setNewLesson({ ...newLesson, scheduled_date: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label htmlFor="lesson-time">Time *</Label>
                            <Input
                              id="lesson-time"
                              type="time"
                              value={newLesson.scheduled_time}
                              onChange={(e) => setNewLesson({ ...newLesson, scheduled_time: e.target.value })}
                            />
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="lesson-duration">Duration (minutes)</Label>
                          <Select
                            value={newLesson.duration_minutes}
                            onValueChange={(value) => setNewLesson({ ...newLesson, duration_minutes: value })}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="15">15 minutes</SelectItem>
                              <SelectItem value="30">30 minutes</SelectItem>
                              <SelectItem value="45">45 minutes</SelectItem>
                              <SelectItem value="60">60 minutes</SelectItem>
                              <SelectItem value="90">90 minutes</SelectItem>
                              <SelectItem value="120">2 hours</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <Button onClick={handleCreateLesson} className="w-full">
                          Schedule {newLesson.event_type === 'lesson' ? 'Lesson' : newLesson.event_type.charAt(0).toUpperCase() + newLesson.event_type.slice(1)}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    className="rounded-md border"
                    modifiers={{
                      lowPractice: (date) => {
                        const sessions = getSessionsForDate(date);
                        const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / 60;
                        return sessions.length > 0 && totalMinutes < 10;
                      },
                      mediumPractice: (date) => {
                        const sessions = getSessionsForDate(date);
                        const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / 60;
                        return sessions.length > 0 && totalMinutes >= 10 && totalMinutes <= 20;
                      },
                      highPractice: (date) => {
                        const sessions = getSessionsForDate(date);
                        const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / 60;
                        return sessions.length > 0 && totalMinutes > 30;
                      },
                      hasSession: (date) => {
                        const sessions = getSessionsForDate(date);
                        const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / 60;
                        return sessions.length > 0 && totalMinutes > 20 && totalMinutes <= 30;
                      },
                      hasLesson: (date) => getLessonsForDate(date).length > 0
                    }}
                    modifiersStyles={{
                      lowPractice: { 
                        backgroundColor: 'hsl(0 84% 60%)', 
                        color: 'white' 
                      },
                      mediumPractice: { 
                        backgroundColor: 'hsl(45 93% 47%)', 
                        color: 'white' 
                      },
                      highPractice: { 
                        backgroundColor: 'hsl(142 71% 45%)', 
                        color: 'white' 
                      },
                      hasSession: { 
                        backgroundColor: 'hsl(var(--music-primary))', 
                        color: 'hsl(var(--background))' 
                      },
                      hasLesson: {
                        border: '2px solid hsl(221 83% 53%)',
                        borderRadius: '50%',
                        fontWeight: 'bold'
                      }
                    }}
                  />
                  {/* Practice Duration Legend */}
                  <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded" style={{ backgroundColor: 'hsl(0 84% 60%)' }} />
                      <span className="text-muted-foreground">&lt; 10 min</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded" style={{ backgroundColor: 'hsl(45 93% 47%)' }} />
                      <span className="text-muted-foreground">10-20 min</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded" style={{ backgroundColor: 'hsl(142 71% 45%)' }} />
                      <span className="text-muted-foreground">&gt; 30 min</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full border-2" style={{ borderColor: 'hsl(221 83% 53%)' }} />
                      <span className="text-muted-foreground">Scheduled Event</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>
                    {format(selectedDate, 'PPP')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Scheduled Events */}
                  {getLessonsForDate(selectedDate).length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-muted-foreground mb-2">Scheduled Events</h4>
                      <div className="space-y-2">
                        {getLessonsForDate(selectedDate).map((lesson) => {
                          const eventType = lesson.event_type || 'lesson';
                          const badgeColors: Record<string, string> = {
                            lesson: 'border-blue-500 text-blue-600',
                            recital: 'border-purple-500 text-purple-600',
                            performance: 'border-pink-500 text-pink-600',
                            masterclass: 'border-amber-500 text-amber-600',
                            workshop: 'border-green-500 text-green-600',
                            other: 'border-gray-500 text-gray-600'
                          };
                          const bgColors: Record<string, string> = {
                            lesson: 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800',
                            recital: 'bg-purple-50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800',
                            performance: 'bg-pink-50 dark:bg-pink-950/20 border-pink-200 dark:border-pink-800',
                            masterclass: 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800',
                            workshop: 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800',
                            other: 'bg-gray-50 dark:bg-gray-950/20 border-gray-200 dark:border-gray-800'
                          };
                          return (
                            <div key={lesson.id} className={`border rounded-lg p-3 ${bgColors[eventType] || bgColors.lesson}`}>
                              <div className="flex items-start justify-between">
                                <div>
                                  <h4 className="font-medium">{lesson.title}</h4>
                                  <p className="text-sm text-muted-foreground">
                                    {format(new Date(lesson.scheduled_at), 'h:mm a')} • {lesson.duration_minutes} min
                                  </p>
                                  {lesson.description && (
                                    <p className="text-sm text-muted-foreground mt-1">
                                      {lesson.description}
                                    </p>
                                  )}
                                </div>
                                <Badge variant="outline" className={badgeColors[eventType] || badgeColors.lesson}>
                                  {eventType.charAt(0).toUpperCase() + eventType.slice(1)}
                                </Badge>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Practice Sessions */}
                  <div>
                    <h4 className="font-medium text-sm text-muted-foreground mb-2">Practice Sessions</h4>
                    {selectedDateSessions.length === 0 ? (
                      <p className="text-muted-foreground text-sm">No practice sessions on this date.</p>
                    ) : (
                      <div className="space-y-2">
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
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="assignments" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Assignments ({assignments.length})
                </CardTitle>
                <Dialog open={showAssignmentDialog} onOpenChange={setShowAssignmentDialog}>
                  <DialogTrigger asChild>
                    <Button className="gap-2">
                      <Plus className="h-4 w-4" />
                      Create Assignment
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                      <DialogTitle>Create New Assignment</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="piece_title">Piece Title</Label>
                        <Input
                          id="piece_title"
                          value={newAssignment.piece_title}
                          onChange={(e) => setNewAssignment({...newAssignment, piece_title: e.target.value})}
                          placeholder="e.g., Moonlight Sonata"
                        />
                      </div>
                      <div>
                        <Label htmlFor="piece_composer">Composer</Label>
                        <Input
                          id="piece_composer"
                          value={newAssignment.piece_composer}
                          onChange={(e) => setNewAssignment({...newAssignment, piece_composer: e.target.value})}
                          placeholder="e.g., Ludwig van Beethoven"
                        />
                      </div>
                      <div>
                        <Label htmlFor="difficulty_level">Difficulty Level</Label>
                        <Select 
                          value={newAssignment.difficulty_level} 
                          onValueChange={(value) => {
                            console.log('Difficulty level selected:', value);
                            setNewAssignment({...newAssignment, difficulty_level: value});
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select difficulty (optional)" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Beginner">Beginner</SelectItem>
                            <SelectItem value="Intermediate">Intermediate</SelectItem>
                            <SelectItem value="Advanced">Advanced</SelectItem>
                            <SelectItem value="Expert">Expert</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="due_date">Due Date</Label>
                        <Input
                          id="due_date"
                          type="date"
                          value={newAssignment.due_date}
                          onChange={(e) => setNewAssignment({...newAssignment, due_date: e.target.value})}
                        />
                      </div>
                      <div>
                        <Label htmlFor="piece_description">Description</Label>
                        <Textarea
                          id="piece_description"
                          value={newAssignment.piece_description}
                          onChange={(e) => setNewAssignment({...newAssignment, piece_description: e.target.value})}
                          placeholder="Description of the piece or specific requirements"
                        />
                      </div>
                      <div>
                        <Label htmlFor="notes">Notes</Label>
                        <Textarea
                          id="notes"
                          value={newAssignment.notes}
                          onChange={(e) => setNewAssignment({...newAssignment, notes: e.target.value})}
                          placeholder="Additional notes or instructions"
                        />
                      </div>
                      
                      <div>
                        <Label>Sheet Music</Label>
                        <div className="space-y-3">
                          {uploadedFile ? (
                            <div className="flex items-center gap-2 p-3 border rounded bg-secondary">
                              <FileText className="h-4 w-4" />
                              <span className="text-sm flex-1">{uploadedFile.name}</span>
                              <Button 
                                size="sm" 
                                variant="ghost" 
                                onClick={() => setUploadedFile(null)}
                              >
                                Remove
                              </Button>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 gap-2">
                              {isMobile && (
                                <Button 
                                  type="button"
                                  variant="outline" 
                                  onClick={handleCameraCapture}
                                  className="gap-2"
                                >
                                  <Camera className="h-4 w-4" />
                                  Take Photo
                                </Button>
                              )}
                              <Button 
                                type="button"
                                variant="outline" 
                                onClick={handleFileSelect}
                                className="gap-2"
                              >
                                <Upload className="h-4 w-4" />
                                Upload Sheet Music
                              </Button>
                            </div>
                          )}
                          <p className="text-xs text-muted-foreground">
                            For note-by-note feedback on what the student plays, upload MusicXML (.musicxml, .mxl) or MIDI (.mid). PDFs and photos are shown to the student but can't be checked.
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setShowAssignmentDialog(false)}>
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleCreateAssignment} 
                          disabled={!newAssignment.piece_title || uploading}
                        >
                          {uploading ? "Uploading..." : "Create Assignment"}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {assignments.length === 0 ? (
                  <div className="text-center py-8">
                    <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No assignments yet</h3>
                    <p className="text-muted-foreground mb-4">
                      Create the first assignment for this student.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {assignments.map((assignment) => (
                      <div key={assignment.id} className="border rounded-lg p-4">
                        {editingAssignment === assignment.id ? (
                          // Edit mode
                          <div className="space-y-4">
                            <div className="grid md:grid-cols-2 gap-4">
                              <div>
                                <Label htmlFor="edit_piece_title">Piece Title *</Label>
                                <Input
                                  id="edit_piece_title"
                                  value={editData?.piece_title || ""}
                                  onChange={(e) => setEditData(prev => prev ? {...prev, piece_title: e.target.value} : null)}
                                />
                              </div>
                              <div>
                                <Label htmlFor="edit_piece_composer">Composer</Label>
                                <Input
                                  id="edit_piece_composer"
                                  value={editData?.piece_composer || ""}
                                  onChange={(e) => setEditData(prev => prev ? {...prev, piece_composer: e.target.value} : null)}
                                />
                              </div>
                              <div>
                                <Label htmlFor="edit_difficulty_level">Difficulty Level</Label>
                                <Select 
                                  value={editData?.difficulty_level || ""} 
                                  onValueChange={(value) => setEditData(prev => prev ? {...prev, difficulty_level: value} : null)}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select difficulty" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Beginner">Beginner</SelectItem>
                                    <SelectItem value="Intermediate">Intermediate</SelectItem>
                                    <SelectItem value="Advanced">Advanced</SelectItem>
                                    <SelectItem value="Expert">Expert</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Label htmlFor="edit_due_date">Due Date</Label>
                                <Input
                                  id="edit_due_date"
                                  type="date"
                                  value={editData?.due_date || ""}
                                  onChange={(e) => setEditData(prev => prev ? {...prev, due_date: e.target.value} : null)}
                                />
                              </div>
                            </div>
                            <div>
                              <Label htmlFor="edit_piece_description">Description</Label>
                              <Textarea
                                id="edit_piece_description"
                                value={editData?.piece_description || ""}
                                onChange={(e) => setEditData(prev => prev ? {...prev, piece_description: e.target.value} : null)}
                              />
                            </div>
                            <div>
                              <Label htmlFor="edit_notes">Teacher Notes</Label>
                              <Textarea
                                id="edit_notes"
                                value={editData?.notes || ""}
                                onChange={(e) => setEditData(prev => prev ? {...prev, notes: e.target.value} : null)}
                              />
                            </div>
                            
                            <div>
                              <Label>Sheet Music Files</Label>
                              <div className="space-y-3">
                                {/* Show existing files */}
                                {getFilesForAssignment(editData?.id || '').map((file) => (
                                  <div key={file.id} className="flex items-center gap-2 p-3 border rounded bg-secondary">
                                    <FileText className="h-4 w-4" />
                                    <span className="text-sm flex-1">{file.filename}</span>
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      onClick={() => window.open(file.file_url, '_blank')}
                                      className="gap-1"
                                    >
                                      <Download className="h-3 w-3" />
                                      View
                                    </Button>
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      onClick={() => handleDeleteFile(file.id)}
                                      className="text-red-600 hover:text-red-700"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                ))}

                                {/* Show legacy file if exists and no new files */}
                                {editData?.sheet_music_url && getFilesForAssignment(editData.id).length === 0 && (
                                  <div className="flex items-center gap-2 p-3 border rounded bg-secondary">
                                    <FileText className="h-4 w-4" />
                                    <span className="text-sm flex-1">
                                      Legacy: {editData.sheet_music_filename}
                                    </span>
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      onClick={() => window.open(editData.sheet_music_url!, '_blank')}
                                      className="gap-1"
                                    >
                                      <Download className="h-3 w-3" />
                                      View
                                    </Button>
                                  </div>
                                )}
                                
                                {/* Show new file being uploaded */}
                                {editUploadedFile && (
                                  <div className="flex items-center gap-2 p-3 border rounded bg-accent">
                                    <FileText className="h-4 w-4" />
                                    <span className="text-sm flex-1">New: {editUploadedFile.name}</span>
                                    <Button 
                                      size="sm" 
                                      variant="ghost" 
                                      onClick={() => setEditUploadedFile(null)}
                                    >
                                      Remove
                                    </Button>
                                  </div>
                                )}
                                
                                {/* Upload buttons */}
                                <div className="grid grid-cols-1 gap-2">
                                  {isMobile && (
                                    <Button 
                                      type="button"
                                      variant="outline" 
                                      onClick={handleEditCameraCapture}
                                      className="gap-2"
                                    >
                                      <Camera className="h-4 w-4" />
                                      Take Photo
                                    </Button>
                                  )}
                                  <Button 
                                    type="button"
                                    variant="outline" 
                                    onClick={handleEditFileSelect}
                                    className="gap-2"
                                  >
                                    <Upload className="h-4 w-4" />
                                    Add More Sheet Music
                                  </Button>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  Upload additional sheet music files. All files will be available to the student. Add a MusicXML or MIDI file to turn on practice feedback.
                                </p>
                              </div>
                            </div>
                            
                            <div className="flex gap-2">
                              <Button onClick={handleUpdateAssignment} disabled={updating || uploading}>
                                <Save className="h-3 w-3 mr-1" />
                                {(updating || uploading) ? "Saving..." : "Save Changes"}
                              </Button>
                              <Button variant="outline" onClick={handleCancelEdit}>
                                <X className="h-3 w-3 mr-1" />
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          // View mode
                          <>
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-semibold">{assignment.piece_title}</h4>
                                  {assignment.student_id ? (
                                    <Badge variant="secondary">Individual</Badge>
                                  ) : (
                                    <Badge variant="outline">Class-wide</Badge>
                                  )}
                                  {assignment.completed_at && (
                                    <Badge variant="default" className="bg-green-100 text-green-800">
                                      <CheckCircle className="h-3 w-3 mr-1" />
                                      Completed
                                    </Badge>
                                  )}
                                </div>
                                {assignment.piece_composer && (
                                  <p className="text-sm text-muted-foreground">by {assignment.piece_composer}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                {assignment.difficulty_level && (
                                  <Badge variant="outline">{assignment.difficulty_level}</Badge>
                                )}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => navigate(`/assignment/${assignment.id}`)}
                                >
                                  Practice results
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEditAssignment(assignment)}
                                >
                                  <Edit className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant={assignment.completed_at ? "outline" : "default"}
                                  onClick={() => toggleAssignmentCompletion(assignment.id, !!assignment.completed_at)}
                                  className="gap-1"
                                >
                                  {assignment.completed_at ? (
                                    <>
                                      <AlertCircle className="h-3 w-3" />
                                      Mark Incomplete
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle className="h-3 w-3" />
                                      Mark Complete
                                    </>
                                  )}
                                </Button>
                              </div>
                            </div>
                            
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Assigned:</span>
                                <span>{format(new Date(assignment.assigned_at), 'PPp')}</span>
                              </div>
                              {assignment.due_date && (
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Due:</span>
                                  <span className={new Date(assignment.due_date) < new Date() && !assignment.completed_at ? 'text-red-600 font-medium' : ''}>
                                    {format(new Date(assignment.due_date), 'PPP')}
                                  </span>
                                </div>
                              )}
                              {assignment.completed_at && (
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Completed:</span>
                                  <span className="text-green-600">{format(new Date(assignment.completed_at), 'PPp')}</span>
                                </div>
                              )}
                            </div>

                            {assignment.piece_description && (
                              <div className="mt-3 p-3 bg-secondary rounded text-sm">
                                <strong>Description:</strong> {assignment.piece_description}
                              </div>
                            )}
                            
                            {assignment.notes && (
                              <div className="mt-2 p-3 bg-muted rounded text-sm">
                                <strong>Notes:</strong> {assignment.notes}
                              </div>
                            )}

                            {/* Display all sheet music files */}
                            {(getFilesForAssignment(assignment.id).length > 0 || assignment.sheet_music_url) && (
                              <div className="mt-3 p-3 border rounded">
                                <div className="space-y-2">
                                  <span className="text-sm font-medium flex items-center gap-2">
                                    <FileText className="h-4 w-4" />
                                    Sheet Music Files:
                                  </span>
                                  
                                  {/* New files from assignment_files table */}
                                  {getFilesForAssignment(assignment.id).map((file) => (
                                    <div key={file.id} className="flex items-center gap-2 p-2 bg-secondary rounded">
                                      <span className="text-sm flex-1">{file.filename}</span>
                                      <Button 
                                        size="sm" 
                                        variant="outline"
                                        onClick={() => window.open(file.file_url, '_blank')}
                                        className="gap-1"
                                      >
                                        <Download className="h-3 w-3" />
                                        View
                                      </Button>
                                    </div>
                                  ))}
                                  
                                  {/* Legacy file if exists and no new files */}
                                  {assignment.sheet_music_url && getFilesForAssignment(assignment.id).length === 0 && (
                                    <div className="flex items-center gap-2 p-2 bg-secondary rounded">
                                      <span className="text-sm flex-1">{assignment.sheet_music_filename}</span>
                                      <Button 
                                        size="sm" 
                                        variant="outline"
                                        onClick={() => window.open(assignment.sheet_music_url!, '_blank')}
                                        className="gap-1"
                                      >
                                        <Download className="h-3 w-3" />
                                        View
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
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