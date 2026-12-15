import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { 
  ArrowLeft, 
  Music,
  BookOpen,
  CheckCircle,
  Info
} from "lucide-react";
import { PracticeSession } from "@/components/practice/PracticeSession";
import { PracticeHistory } from "@/components/practice/PracticeHistory";
import { detectScoreFormat, isPlayableFormat } from "@/lib/practice/scoreLoaders";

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
  sheet_music_url: string;
  sheet_music_filename: string;
  class_id: string;
}

interface AssignmentFile {
  id: string;
  file_url: string;
  filename: string;
}

export const AssignmentViewer = () => {
  const { assignmentId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [assignmentFiles, setAssignmentFiles] = useState<AssignmentFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const [role, setRole] = useState<string | null>(null);
  const [historyKey, setHistoryKey] = useState(0);

  useEffect(() => {
    if (assignmentId) {
      loadAssignmentData();
    }
  }, [assignmentId]);

  const loadAssignmentData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase.from('profiles').select('role').eq('user_id', user.id).maybeSingle();
        setRole(profile?.role ?? null);
      }

      // Get assignment data
      const { data: assignmentData, error: assignmentError } = await supabase
        .from('assignments')
        .select('*')
        .eq('id', assignmentId)
        .single();

      if (assignmentError) throw assignmentError;
      setAssignment(assignmentData);

      // Get assignment files
      const { data: filesData, error: filesError } = await supabase
        .from('assignment_files')
        .select('*')
        .eq('assignment_id', assignmentId)
        .order('uploaded_at', { ascending: true });

      if (filesError) throw filesError;
      setAssignmentFiles(filesData || []);

      // Open the first file that can be played for feedback, if there is one.
      const combined = [
        ...(assignmentData.sheet_music_url ? [{ filename: assignmentData.sheet_music_filename || assignmentData.sheet_music_url }] : []),
        ...(filesData || []),
      ];
      const playable = combined.findIndex((f) => isPlayableFormat(detectScoreFormat(f.filename)));
      setCurrentFileIndex(playable >= 0 ? playable : 0);

    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const markComplete = async () => {
    if (!assignment) return;
    
    try {
      const { error } = await supabase
        .from('assignments')
        .update({ completed_at: new Date().toISOString() })
        .eq('id', assignment.id);

      if (error) throw error;

      toast({
        title: "Assignment marked complete",
        description: "Great job finishing this piece!",
      });

      setAssignment({ ...assignment, completed_at: new Date().toISOString() });
    } catch (error: any) {
      toast({
        title: "Error updating assignment",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  // Files are stored with their full public URL; older rows may hold a storage path instead.
  const resolveFileUrl = (fileUrl: string) =>
    /^https?:\/\//.test(fileUrl) ? fileUrl : supabase.storage.from('sheet-music').getPublicUrl(fileUrl).data.publicUrl;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background flex items-center justify-center">
        <div className="text-center">
          <Music className="h-12 w-12 text-music-primary mx-auto mb-4 animate-pulse" />
          <p>Loading assignment...</p>
        </div>
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background flex items-center justify-center">
        <div className="text-center">
          <p>Assignment not found</p>
          <Button onClick={() => navigate(-1)} className="mt-4">
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  const allFiles = [
    ...(assignment.sheet_music_url ? [{ id: 'legacy', file_url: assignment.sheet_music_url, filename: assignment.sheet_music_filename || assignment.sheet_music_url }] : []),
    ...assignmentFiles
  ];
  const currentFile = allFiles[currentFileIndex] ?? allFiles[0];
  const currentUrl = currentFile ? resolveFileUrl(currentFile.file_url) : null;
  const currentFormat = currentFile ? detectScoreFormat(currentFile.filename || currentFile.file_url) : "unknown";
  const isTeacher = role === 'teacher';

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => navigate(-1)}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-music-primary" />
                <h1 className="text-xl font-bold">{assignment.piece_title}</h1>
                {assignment.piece_composer && (
                  <span className="text-muted-foreground">by {assignment.piece_composer}</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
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
              {assignment.completed_at ? (
                <Badge variant="outline" className="text-green-600 border-green-600">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Completed
                </Badge>
              ) : (
                <Button onClick={markComplete} size="sm">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Mark Complete
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Assignment Info Sidebar */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Assignment Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {assignment.piece_description && (
                  <div>
                    <h4 className="font-medium mb-1">Description</h4>
                    <p className="text-sm text-muted-foreground">{assignment.piece_description}</p>
                  </div>
                )}
                <div>
                  <h4 className="font-medium mb-1">Assigned</h4>
                  <p className="text-sm text-muted-foreground">
                    {new Date(assignment.assigned_at).toLocaleDateString()}
                  </p>
                </div>
                {assignment.due_date && (
                  <div>
                    <h4 className="font-medium mb-1">Due Date</h4>
                    <p className="text-sm text-muted-foreground">
                      {new Date(assignment.due_date).toLocaleDateString()}
                    </p>
                  </div>
                )}
                {assignment.notes && (
                  <div>
                    <h4 className="font-medium mb-1">Teacher Notes</h4>
                    <p className="text-sm text-muted-foreground">{assignment.notes}</p>
                  </div>
                )}
                
                {/* Sheet Music Files */}
                {allFiles.length > 1 && (
                  <div>
                    <h4 className="font-medium mb-2">Sheet Music Files</h4>
                    <div className="space-y-1">
                      {allFiles.map((file, index) => (
                        <Button
                          key={file.id}
                          variant={index === currentFileIndex ? "default" : "ghost"}
                          size="sm"
                          className="w-full justify-start text-xs"
                          onClick={() => setCurrentFileIndex(index)}
                        >
                          <span className="truncate">{file.filename}</span>
                          {isPlayableFormat(detectScoreFormat(file.filename)) && (
                            <span className="ml-auto pl-2 text-[10px] uppercase opacity-70">feedback</span>
                          )}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            <div className="mt-6">
              <PracticeHistory assignmentId={assignment.id} showStudentNames={isTeacher} refreshKey={historyKey} />
            </div>
          </div>

          {/* Sheet Music Viewer */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Music className="h-5 w-5" />
                  Sheet Music
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!currentFile || !currentUrl ? (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground py-12">
                    <div className="text-center">
                      <Music className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No sheet music available for this assignment</p>
                    </div>
                  </div>
                ) : isPlayableFormat(currentFormat) ? (
                  <PracticeSession
                    key={currentUrl}
                    assignmentId={assignment.id}
                    fileUrl={currentUrl}
                    filename={currentFile.filename}
                    saveAttempts={!isTeacher}
                    onAttemptSaved={() => setHistoryKey((k) => k + 1)}
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-start gap-2 rounded-md border bg-muted/40 p-3 text-sm">
                      <Info className="h-4 w-4 mt-0.5 shrink-0" />
                      <p>
                        {isTeacher
                          ? "To give students note-by-note feedback, also upload this piece as MusicXML (.musicxml, .mxl) or MIDI (.mid). Most notation apps export MusicXML, and MuseScore (free) can import a PDF and save it as MusicXML."
                          : "This file can be read but not checked. Note-by-note feedback works when your teacher adds the piece as a MusicXML or MIDI file."}
                      </p>
                    </div>
                    {currentFormat === 'pdf' ? (
                      <iframe src={currentUrl} title={currentFile.filename} className="w-full h-[80vh] rounded border" />
                    ) : (
                      <img src={currentUrl} alt="Sheet music" className="w-full h-auto" />
                    )}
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
