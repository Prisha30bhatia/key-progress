import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { 
  ArrowLeft, 
  Play, 
  Pause, 
  Circle, 
  RotateCcw,
  Volume2, 
  Clock,
  Music,
  BookOpen,
  CheckCircle,
  Timer,
  Upload,
  FileMusic
} from "lucide-react";
import { MusicUpload } from "@/components/MusicUpload";
import { InteractiveSheetMusic } from "@/components/InteractiveSheetMusic";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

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
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [tempo, setTempo] = useState([120]);
  const [myPartVolume, setMyPartVolume] = useState([50]);
  const [metronomeVolume, setMetronomeVolume] = useState([30]);
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const [showMusicUpload, setShowMusicUpload] = useState(false);
  const [selectedMusicUpload, setSelectedMusicUpload] = useState<any>(null);
  const [showInteractiveMusic, setShowInteractiveMusic] = useState(false);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [currentAudioSequence, setCurrentAudioSequence] = useState<any[]>([]);
  const [playbackTimeouts, setPlaybackTimeouts] = useState<NodeJS.Timeout[]>([]);
  const [currentPlaybackPosition, setCurrentPlaybackPosition] = useState(-1);
  const [startFromNoteIndex, setStartFromNoteIndex] = useState(0);

  useEffect(() => {
    if (assignmentId) {
      loadAssignmentData();
    }
  }, [assignmentId]);

  const loadAssignmentData = async () => {
    try {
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

  const handlePlayPause = async () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      await startPlayback();
    }
    setIsPlaying(!isPlaying);
  };

  const handleStop = () => {
    stopPlayback();
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleReset = () => {
    stopPlayback();
    setCurrentTime(0);
    setTempo([120]);
    setMyPartVolume([50]);
    setMetronomeVolume([30]);
    setIsPlaying(false);
  };

  const startPlayback = async () => {
    if (!assignment?.sheet_music_url) {
      toast({
        title: "No Sheet Music",
        description: "No sheet music available for playback",
        variant: "destructive",
      });
      return;
    }

    try {
      // Initialize audio context with user interaction (required by browsers)
      let ctx = audioContext;
      if (!ctx) {
        ctx = new AudioContext();
        setAudioContext(ctx);
      }
      
      // Resume audio context if suspended (browser requirement)
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      toast({
        title: "Analyzing Sheet Music",
        description: "Reading notes from the sheet music...",
      });

      // First analyze the sheet music to get the actual notes
      const { data: analysisData, error: analysisError } = await supabase.functions.invoke('analyze-sheet-music', {
        body: { 
          imageUrl: assignment.sheet_music_url,
          assignmentId: assignment.id
        }
      });

      if (analysisError) {
        console.error('Analysis error:', analysisError);
        toast({
          title: "Analysis Error",
          description: "Could not analyze sheet music. Using demo notes instead.",
          variant: "destructive",
        });
        // Fall back to mock notes if analysis fails
        const mockNotes = generateMockSheetMusicNotes();
        await generateAndPlayAudio(mockNotes);
        return;
      }

      const detectedNotes = analysisData.detectedNotes || [];
      
      if (detectedNotes.length === 0) {
        toast({
          title: "No Notes Detected",
          description: "Using demo notes for playback",
        });
        const mockNotes = generateMockSheetMusicNotes();
        await generateAndPlayAudio(mockNotes);
        return;
      }

      // Convert detected notes to the format expected by the audio generator
      const audioNotes = detectedNotes.map((note: any) => ({
        note_name: note.note_name,
        duration: note.duration || "quarter",
        measure_number: note.measure_number || 1,
        beat_position: note.beat_position || 1
      }));

      await generateAndPlayAudio(audioNotes);

    } catch (error: any) {
      console.error('Playback error:', error);
      toast({
        title: "Playback Error", 
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const generateAndPlayAudio = async (notes: any[]) => {
    toast({
      title: "Generating Audio",
      description: "Creating playback sequence...",
    });

    // Call the edge function to generate audio sequence
    const { data, error } = await supabase.functions.invoke('generate-sheet-music-audio', {
      body: { 
        notes: notes, 
        tempo: tempo[0] 
      }
    });

    if (error) {
      console.error('Error generating audio:', error);
      toast({
        title: "Audio Generation Error",
        description: "Could not generate audio for sheet music",
        variant: "destructive",
      });
      return;
    }

    setCurrentAudioSequence(data.audioSequence);
    
    // Play the audio sequence
    playAudioSequence(data.audioSequence);

    toast({
      title: "Playing Sheet Music",
      description: `Playing ${notes.length} detected notes at ${tempo[0]} BPM`,
    });
  };

  const stopPlayback = () => {
    // Clear all timeouts
    playbackTimeouts.forEach(timeout => clearTimeout(timeout));
    setPlaybackTimeouts([]);
    setCurrentTime(0);
    setCurrentPlaybackPosition(-1);
    setStartFromNoteIndex(0);
  };

  const playAudioSequence = (audioSequence: any[]) => {
    const ctx = audioContext || new AudioContext();
    const timeouts: NodeJS.Timeout[] = [];

    // Filter audio sequence to start from specified note index
    const filteredSequence = audioSequence.slice(startFromNoteIndex);
    
    filteredSequence.forEach((note, index) => {
      const actualNoteIndex = startFromNoteIndex + index;
      const timeout = setTimeout(() => {
        setCurrentPlaybackPosition(actualNoteIndex);
        playTone(ctx, note.frequency, note.duration, note.volume);
        setCurrentTime(note.startTime);
      }, note.startTime * 1000);
      
      timeouts.push(timeout);
    });

    // Clear playback position when done
    const finalTimeout = setTimeout(() => {
      setCurrentPlaybackPosition(-1);
      setIsPlaying(false);
    }, (filteredSequence[filteredSequence.length - 1]?.startTime + filteredSequence[filteredSequence.length - 1]?.duration) * 1000);
    
    timeouts.push(finalTimeout);
    setPlaybackTimeouts(timeouts);
  };

  const playTone = (ctx: AudioContext, frequency: number, duration: number, volume: number = 0.4) => {
    // Create a more realistic piano-like sound using multiple oscillators
    const fundamental = ctx.createOscillator();
    const harmonic1 = ctx.createOscillator();
    const harmonic2 = ctx.createOscillator();
    
    const gainNode = ctx.createGain();
    const harmonic1Gain = ctx.createGain();
    const harmonic2Gain = ctx.createGain();
    
    // Mix the oscillators for a richer piano-like sound
    fundamental.connect(gainNode);
    harmonic1.connect(harmonic1Gain);
    harmonic2.connect(harmonic2Gain);
    
    harmonic1Gain.connect(gainNode);
    harmonic2Gain.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    // Set frequencies (fundamental + harmonics)
    fundamental.frequency.value = frequency;
    harmonic1.frequency.value = frequency * 2; // Octave
    harmonic2.frequency.value = frequency * 3; // Fifth
    
    // Use triangle wave for more mellow piano-like sound
    fundamental.type = 'triangle';
    harmonic1.type = 'sine';
    harmonic2.type = 'sine';
    
    // Set volumes with harmonics being quieter
    const finalVolume = volume * (myPartVolume[0] / 100);
    gainNode.gain.setValueAtTime(finalVolume, ctx.currentTime);
    harmonic1Gain.gain.setValueAtTime(finalVolume * 0.3, ctx.currentTime);
    harmonic2Gain.gain.setValueAtTime(finalVolume * 0.1, ctx.currentTime);
    
    // Piano-like envelope (quick attack, gradual decay)
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration * 0.8);
    harmonic1Gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration * 0.6);
    harmonic2Gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration * 0.4);
    
    // Start and stop all oscillators
    const startTime = ctx.currentTime;
    const endTime = startTime + duration;
    
    [fundamental, harmonic1, harmonic2].forEach(osc => {
      osc.start(startTime);
      osc.stop(endTime);
    });
  };

  const generateMockSheetMusicNotes = () => {
    // Generate "Twinkle Twinkle Little Star" note pattern
    const twinklePattern = [
      'C4', 'C4', 'G4', 'G4', 'A4', 'A4', 'G4',      // Twinkle twinkle little star
      'F4', 'F4', 'E4', 'E4', 'D4', 'D4', 'C4'       // How I wonder what you are
    ];
    
    const durations = [
      'quarter', 'quarter', 'quarter', 'quarter', 'quarter', 'quarter', 'half',
      'quarter', 'quarter', 'quarter', 'quarter', 'quarter', 'quarter', 'half'
    ];
    
    return twinklePattern.map((note, i) => ({
      note_name: note,
      duration: durations[i] || 'quarter',
      measure_number: Math.floor(i / 4) + 1,
      beat_position: (i % 4) + 1
    }));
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

  const getCurrentSheetMusic = () => {
    if (assignmentFiles.length > 0) {
      return supabase.storage.from('sheet-music').getPublicUrl(assignmentFiles[currentFileIndex].file_url).data.publicUrl;
    }
    if (assignment?.sheet_music_url) {
      return assignment.sheet_music_url;
    }
    return null;
  };

  const handleNoteClickForPlayback = (noteIndex: number) => {
    setStartFromNoteIndex(noteIndex);
    
    // Stop current playback if running
    if (isPlaying) {
      stopPlayback();
      setIsPlaying(false);
    }
    
    // Start playback from the selected note
    if (currentAudioSequence.length > 0) {
      playAudioSequence(currentAudioSequence);
      setIsPlaying(true);
    }
  };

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
    ...(assignment.sheet_music_url ? [{ id: 'legacy', file_url: assignment.sheet_music_url, filename: assignment.sheet_music_filename || 'Sheet Music' }] : []),
    ...assignmentFiles
  ];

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
              <Button onClick={() => setShowMusicUpload(true)} size="sm" variant="outline">
                <Upload className="h-3 w-3 mr-1" />
                Upload Music
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Control Panel */}
      <div className="border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            {/* Transport Controls */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={handleReset}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handlePlayPause}
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handleStop}
                className="relative"
              >
                <div className="w-6 h-6 rounded-full bg-white border border-gray-300 flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                </div>
              </Button>
            </div>

            {/* Volume Controls */}
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">My Part</span>
                <Volume2 className="h-4 w-4" />
                <Slider
                  value={myPartVolume}
                  onValueChange={setMyPartVolume}
                  max={100}
                  step={1}
                  className="w-20"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Metronome</span>
                <Timer className="h-4 w-4" />
                <Slider
                  value={metronomeVolume}
                  onValueChange={setMetronomeVolume}
                  max={100}
                  step={1}
                  className="w-20"
                />
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span className="text-sm font-medium">Tempo: {tempo[0]}</span>
                <Slider
                  value={tempo}
                  onValueChange={setTempo}
                  min={60}
                  max={200}
                  step={1}
                  className="w-20"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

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
                          {file.filename}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sheet Music Viewer */}
          <div className="lg:col-span-3">
            <Card className="h-[600px]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Music className="h-5 w-5" />
                  Sheet Music
                  {allFiles.length > 1 && (
                    <span className="text-sm font-normal text-muted-foreground">
                      ({currentFileIndex + 1} of {allFiles.length})
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="h-full">
                {getCurrentSheetMusic() ? (
                  <div className="w-full h-full flex items-center justify-center bg-white rounded-lg overflow-hidden">
                    <img
                      src={getCurrentSheetMusic()!}
                      alt="Sheet Music"
                      className="max-w-full max-h-full object-contain"
                      onError={(e) => {
                        console.error('Error loading sheet music:', e);
                        toast({
                          title: "Error loading sheet music",
                          description: "The sheet music file could not be loaded",
                          variant: "destructive",
                        });
                      }}
                    />
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <Music className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No sheet music available for this assignment</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Music Upload Dialog */}
      <Dialog open={showMusicUpload} onOpenChange={setShowMusicUpload}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Upload Music Files</DialogTitle>
          </DialogHeader>
          <MusicUpload 
            assignmentId={assignment?.id || ''}
            userRole="student"
            onUploadComplete={() => {
              toast({
                title: "Upload complete",
                description: "Your music file has been uploaded successfully",
              });
            }}
            onViewNotes={(upload) => {
              setSelectedMusicUpload(upload);
              setShowMusicUpload(false);
              setShowInteractiveMusic(true);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Interactive Sheet Music Dialog */}
      <Dialog open={showInteractiveMusic} onOpenChange={setShowInteractiveMusic}>
        <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Interactive Sheet Music</DialogTitle>
          </DialogHeader>
          {selectedMusicUpload && (
            <InteractiveSheetMusic 
              assignmentId={assignment?.id || ''}
              musicUpload={selectedMusicUpload}
              isStudent={true}
              currentPlaybackPosition={currentPlaybackPosition}
              onNoteClickForPlayback={handleNoteClickForPlayback}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};