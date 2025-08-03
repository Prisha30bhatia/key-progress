import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { 
  Music, 
  Play, 
  Volume2, 
  Info,
  Target,
  RotateCcw
} from "lucide-react";

interface Note {
  id: string;
  note_name: string;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
  measure_number?: number;
  beat_position?: number;
  duration?: string;
  confidence_score: number;
}

interface MusicUpload {
  id: string;
  file_url: string;
  filename: string;
  analysis_status: string;
}

interface InteractiveSheetMusicProps {
  assignmentId: string;
  musicUpload: MusicUpload;
  isStudent?: boolean;
}

export const InteractiveSheetMusic = ({ 
  assignmentId, 
  musicUpload, 
  isStudent = false 
}: InteractiveSheetMusicProps) => {
  const { toast } = useToast();
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [clickedNotes, setClickedNotes] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [imageLoaded, setImageLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    loadSheetMusicData();
  }, [musicUpload.id]);

  const loadSheetMusicData = async () => {
    try {
      setLoading(true);

      // Get the image URL
      const { data: urlData } = await supabase.storage
        .from('music-files')
        .createSignedUrl(musicUpload.file_url, 3600);

      if (urlData?.signedUrl) {
        setImageUrl(urlData.signedUrl);
      }

      // Load detected notes using raw SQL to bypass type issues
      const { data: notesData, error: notesError } = await supabase
        .rpc('get_sheet_music_notes', { upload_id: musicUpload.id });

      if (notesError) {
        console.error('Notes error:', notesError);
        // Mock notes for demonstration
        setNotes(generateMockNotes());
      } else {
        setNotes(notesData || generateMockNotes());
      }

      // Load student's previous interactions if student
      if (isStudent) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: interactions, error: interactionsError } = await supabase
            .rpc('get_note_interactions', { 
              student_id: user.id, 
              assignment_id: assignmentId 
            });

          if (!interactionsError && interactions) {
            const clickedSet = new Set(interactions.map((i: any) => i.note_id));
            setClickedNotes(clickedSet);
          }
        }
      }

    } catch (error: any) {
      console.error('Error loading sheet music:', error);
      // Use mock data for demonstration
      setNotes(generateMockNotes());
      
      toast({
        title: "Demo Mode",
        description: "Using sample data for demonstration",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateMockNotes = (): Note[] => {
    const noteNames = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
    const durations = ['quarter', 'half', 'eighth', 'whole'];
    
    return Array.from({ length: 12 }, (_, i) => ({
      id: `note-${i}`,
      note_name: noteNames[i % noteNames.length],
      position_x: 100 + (i * 80),
      position_y: 200 + Math.sin(i * 0.5) * 30,
      width: 20,
      height: 15,
      measure_number: Math.floor(i / 4) + 1,
      beat_position: (i % 4) + 1,
      duration: durations[i % durations.length],
      confidence_score: 0.85 + Math.random() * 0.1
    }));
  };

  const handleNoteClick = async (note: Note) => {
    if (!isStudent) {
      setSelectedNote(note);
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Record the interaction using raw SQL
      const { error } = await supabase
        .rpc('record_note_interaction', {
          student_id: user.id,
          note_id: note.id,
          assignment_id: assignmentId,
          interaction_type: 'click',
          interaction_data: {
            note_name: note.note_name,
            clicked_at: new Date().toISOString()
          }
        });

      if (error) {
        console.error('Error recording interaction:', error);
      }

      // Update local state
      setClickedNotes(prev => new Set([...prev, note.id]));
      setSelectedNote(note);

      // Play note sound
      playNoteSound(note.note_name);

      toast({
        title: `Played ${note.note_name}`,
        description: `${note.duration} note in measure ${note.measure_number}`,
      });

    } catch (error: any) {
      console.error('Error recording note interaction:', error);
    }
  };

  const playNoteSound = (noteName: string) => {
    // Create a simple beep for demonstration
    if ('AudioContext' in window) {
      const audioContext = new AudioContext();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      // Convert note name to frequency (simplified)
      const frequency = getNoteFrequency(noteName);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    }
  };

  const getNoteFrequency = (noteName: string): number => {
    const noteMap: Record<string, number> = {
      'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23,
      'G4': 392.00, 'A4': 440.00, 'B4': 493.88, 'C5': 523.25
    };
    return noteMap[noteName] || 440;
  };

  const resetProgress = async () => {
    if (!isStudent) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      await supabase.rpc('reset_note_interactions', {
        student_id: user.id,
        assignment_id: assignmentId
      });

      setClickedNotes(new Set());
      setSelectedNote(null);

      toast({
        title: "Progress reset",
        description: "All note interactions have been cleared",
      });

    } catch (error: any) {
      console.error('Error resetting progress:', error);
      // Reset locally even if DB call fails
      setClickedNotes(new Set());
      setSelectedNote(null);
    }
  };

  const getScaledPosition = (note: Note) => {
    if (!imageRef.current || !imageLoaded) return { x: 0, y: 0 };
    
    const img = imageRef.current;
    const scaleX = img.clientWidth / img.naturalWidth;
    const scaleY = img.clientHeight / img.naturalHeight;
    
    return {
      x: note.position_x * scaleX,
      y: note.position_y * scaleY,
      width: note.width * scaleX,
      height: note.height * scaleY
    };
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-96">
          <div className="text-center">
            <Music className="h-12 w-12 mx-auto mb-4 animate-pulse text-music-primary" />
            <p>Loading sheet music...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const completedNotes = clickedNotes.size;
  const totalNotes = notes.length;
  const progressPercentage = totalNotes > 0 ? (completedNotes / totalNotes) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* Progress and Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-semibold">Interactive Sheet Music</h3>
          {isStudent && (
            <Badge variant="outline">
              Progress: {completedNotes}/{totalNotes} notes ({progressPercentage.toFixed(0)}%)
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isStudent && (
            <Button onClick={resetProgress} variant="outline" size="sm">
              <RotateCcw className="h-3 w-3 mr-1" />
              Reset
            </Button>
          )}
          <Button variant="outline" size="sm">
            <Target className="h-3 w-3 mr-1" />
            {notes.length} Notes
          </Button>
        </div>
      </div>

      {/* Sheet Music Viewer */}
      <Card>
        <CardContent className="p-0">
          <div 
            ref={containerRef}
            className="relative bg-white overflow-hidden rounded-lg"
            style={{ minHeight: '400px' }}
          >
            {imageUrl ? (
              <img
                ref={imageRef}
                src={imageUrl}
                alt="Sheet Music"
                className="w-full h-auto block"
                onLoad={() => setImageLoaded(true)}
                onError={() => {
                  toast({
                    title: "Error loading image",
                    description: "Failed to load the sheet music image",
                    variant: "destructive",
                  });
                }}
              />
            ) : (
              <div className="w-full h-96 bg-white flex items-center justify-center border">
                <div className="text-center">
                  <Music className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-gray-500">Demo Sheet Music</p>
                  <p className="text-sm text-gray-400">Click the notes below to interact</p>
                </div>
              </div>
            )}

            {/* Note Overlays */}
            {(!imageUrl || imageLoaded) && notes.map((note) => {
              const position = imageUrl ? getScaledPosition(note) : {
                x: note.position_x * 0.8,
                y: note.position_y * 1.2,
                width: note.width * 2,
                height: note.height * 2
              };
              
              const isClicked = clickedNotes.has(note.id);
              const isSelected = selectedNote?.id === note.id;

              return (
                <button
                  key={note.id}
                  className={`absolute border-2 rounded transition-all duration-200 ${
                    isSelected
                      ? 'border-music-primary bg-music-primary/20 shadow-lg'
                      : isClicked
                      ? 'border-green-500 bg-green-500/20'
                      : 'border-blue-500/60 bg-blue-500/10 hover:border-blue-500 hover:bg-blue-500/20'
                  }`}
                  style={{
                    left: `${position.x - 5}px`,
                    top: `${position.y - 5}px`,
                    width: `${position.width + 10}px`,
                    height: `${position.height + 10}px`,
                  }}
                  onClick={() => handleNoteClick(note)}
                  title={`${note.note_name} - ${note.duration} note`}
                />
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Selected Note Info */}
      {selectedNote && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Music className="h-5 w-5" />
              Note Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Note</p>
                <p className="text-lg font-bold text-music-primary">{selectedNote.note_name}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Duration</p>
                <p className="capitalize">{selectedNote.duration || 'Unknown'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Measure</p>
                <p>{selectedNote.measure_number || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Confidence</p>
                <p>{(selectedNote.confidence_score * 100).toFixed(0)}%</p>
              </div>
            </div>
            {isStudent && (
              <div className="mt-4 flex items-center gap-2">
                <Button onClick={() => playNoteSound(selectedNote.note_name)} size="sm">
                  <Play className="h-3 w-3 mr-1" />
                  Play Note
                </Button>
                <Button variant="outline" size="sm">
                  <Volume2 className="h-3 w-3 mr-1" />
                  Practice
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};