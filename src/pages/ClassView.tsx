import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useParams } from "react-router-dom";
import { Music, Upload, ArrowLeft, User, Play, Clock, FileAudio, BookOpen, CheckCircle, MessageCircle } from "lucide-react";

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

export const ClassView = () => {
  const { classId } = useParams();
  const [classData, setClassData] = useState<Class | null>(null);
  const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [practiceSessions, setPracticeSessions] = useState<PracticeSession[]>([]);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (classId) {
      loadClassData();
      loadAssignments();
      loadPracticeSessions();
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

      // Get teacher profile
      const { data: teacherData, error: teacherError } = await supabase
        .from('profiles')
        .select('full_name, email')
        .eq('user_id', classData.teacher_id)
        .maybeSingle();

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
      const { data, error } = await supabase
        .from('practice_sessions')
        .select('*')
        .eq('class_id', classId)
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

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !classId) return;

    if (!title.trim()) {
      toast({
        title: "Title required",
        description: "Please enter a title for your practice session",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload file to storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('practice-recordings')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Save practice session record
      const { error: insertError } = await supabase
        .from('practice_sessions')
        .insert({
          student_id: user.id,
          class_id: classId,
          title: title.trim(),
          description: description.trim(),
          file_url: fileName,
          file_name: file.name,
          file_size: file.size,
        });

      if (insertError) throw insertError;

      toast({
        title: "Upload successful",
        description: "Your practice session has been uploaded",
      });

      // Reset form and reload sessions
      setTitle("");
      setDescription("");
      event.target.value = "";
      loadPracticeSessions();
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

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

          {/* Upload and Sessions */}
          <div className="lg:col-span-2 space-y-6">
            {/* Upload Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Upload Practice Session
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Title</label>
                  <Input
                    placeholder="Enter practice session title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Description (optional)</label>
                  <Textarea
                    placeholder="Add notes about your practice session"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Audio/Video File</label>
                  <Input
                    type="file"
                    accept="audio/*,video/*"
                    onChange={handleFileUpload}
                    disabled={uploading}
                  />
                </div>
                {uploading && (
                  <p className="text-sm text-muted-foreground">Uploading...</p>
                )}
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
