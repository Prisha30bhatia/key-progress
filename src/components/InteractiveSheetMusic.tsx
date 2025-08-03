import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Music, 
  Play, 
  Volume2, 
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
  file_url?: string;
  filename: string;
  analysis_status: string;
}

interface InteractiveSheetMusicProps {
  assignmentId: string;
  musicUpload: MusicUpload;
  isStudent?: boolean;
  currentPlaybackPosition?: number;
  onNoteClickForPlayback?: (noteIndex: number) => void;
}

export const InteractiveSheetMusic = ({ 
  assignmentId, 
  musicUpload, 
  isStudent = false,
  currentPlaybackPosition = -1,
  onNoteClickForPlayback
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

      // Use the file URL if available
      if (musicUpload.file_url) {
        setImageUrl(musicUpload.file_url);
      }

      // Generate mock notes for demonstration
      setNotes(generateMockNotes());

      toast({
        title: "Demo Mode",
        description: "Interactive sheet music loaded with sample notes",
      });

    } catch (error: any) {
      console.error('Error loading sheet music:', error);
      setNotes(generateMockNotes());
    } finally {
      setLoading(false);
    }
  };

  const generateMockNotes = (): Note[] => {
    // Generate notes positioned to match typical sheet music layout
    // Assuming standard 4/4 time signature with notes spaced across measures
    
    const notes = [];
    let noteId = 0;
    
    // Generate notes for "Twinkle Twinkle Little Star" with realistic positioning
    const measures = [
      [{ note: 'C4', duration: 'quarter' }, { note: 'C4', duration: 'quarter' }, { note: 'G4', duration: 'quarter' }, { note: 'G4', duration: 'quarter' }],
      [{ note: 'A4', duration: 'quarter' }, { note: 'A4', duration: 'quarter' }, { note: 'G4', duration: 'half' }],
      [{ note: 'F4', duration: 'quarter' }, { note: 'F4', duration: 'quarter' }, { note: 'E4', duration: 'quarter' }, { note: 'E4', duration: 'quarter' }],
      [{ note: 'D4', duration: 'quarter' }, { note: 'D4', duration: 'quarter' }, { note: 'C4', duration: 'half' }]
    ];
    
    // Position notes realistically across the sheet music
    const startX = 120; // Left margin
    const startY = 250; // Staff line position
    const measureWidth = 200; // Width of each measure
    const noteSpacing = 45; // Space between notes within a measure
    const lineHeight = 80; // Space between staff lines
    
    measures.forEach((measure, measureIndex) => {
      const measureX = startX + (measureIndex % 4) * measureWidth; // 4 measures per line
      const measureY = startY + Math.floor(measureIndex / 4) * lineHeight;
      
      let noteXOffset = 0;
      measure.forEach((noteInfo, noteInMeasure) => {
        notes.push({
          id: `note-${noteId}`,
          note_name: noteInfo.note,
          position_x: measureX + noteXOffset,
          position_y: measureY + getStaffPosition(noteInfo.note),
          width: 25,
          height: 20,
          measure_number: measureIndex + 1,
          beat_position: noteInMeasure + 1,
          duration: noteInfo.duration,
          confidence_score: 0.95
        });
        
        noteXOffset += noteInfo.duration === 'half' ? noteSpacing * 2 : noteSpacing;
        noteId++;
      });
    });
    
    return notes;
  };
  
  // Helper function to get vertical position based on note pitch
  const getStaffPosition = (noteName: string): number => {
    const positions: Record<string, number> = {
      'C4': 40,  // Middle C - below staff
      'D4': 35,  // On first ledger line
      'E4': 30,  // Bottom space
      'F4': 25,  // Bottom line
      'G4': 20,  // Second space
      'A4': 15,  // Second line  
      'B4': 10,  // Third space
      'C5': 5,   // Middle line
    };
    return positions[noteName] || 20;
  };

  const handleNoteClick = async (note: Note, noteIndex: number) => {
    setSelectedNote(note);

    // If playback callback is provided, start playback from this note
    if (onNoteClickForPlayback) {
      onNoteClickForPlayback(noteIndex);
      toast({
        title: `Starting playback from ${note.note_name}`,
        description: `Playing from measure ${note.measure_number}`,
      });
      return;
    }

    if (isStudent) {
      // Update local state for students
      setClickedNotes(prev => new Set([...prev, note.id]));

      // Play note sound
      playNoteSound(note.note_name);

      toast({
        title: `Played ${note.note_name}`,
        description: `${note.duration} note in measure ${note.measure_number}`,
      });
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

    setClickedNotes(new Set());
    setSelectedNote(null);

    toast({
      title: "Progress reset",
      description: "All note interactions have been cleared",
    });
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

  const getPlaybackBarPosition = () => {
    if (currentPlaybackPosition < 0 || currentPlaybackPosition >= notes.length) {
      console.log('No playback position or out of range:', currentPlaybackPosition, 'of', notes.length);
      return 0;
    }
    
    const currentNote = notes[currentPlaybackPosition];
    const position = imageUrl ? getScaledPosition(currentNote) : {
      x: currentNote.position_x * 0.8,
      y: currentNote.position_y * 1.2,
      width: currentNote.width * 2,
      height: currentNote.height * 2
    };
    
    console.log('Playback bar position for note', currentPlaybackPosition, ':', position.x);
    return position.x;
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

            {/* Red Progress Bar */}
            {currentPlaybackPosition >= 0 && notes.length > 0 && (
              <div 
                className="absolute top-0 bottom-0 w-1 bg-red-500 z-20 transition-all duration-200"
                style={{
                  left: `${getPlaybackBarPosition()}px`,
                }}
              />
            )}

            {/* Note Overlays */}
            {(!imageUrl || imageLoaded) && notes.map((note, noteIndex) => {
              const position = imageUrl ? getScaledPosition(note) : {
                x: note.position_x * 0.8,
                y: note.position_y * 1.2,
                width: note.width * 2,
                height: note.height * 2
              };
              
              const isClicked = clickedNotes.has(note.id);
              const isSelected = selectedNote?.id === note.id;
              const isCurrentlyPlaying = currentPlaybackPosition === noteIndex;

              return (
                <button
                  key={note.id}
                  className={`absolute border-2 rounded transition-all duration-200 ${
                    isCurrentlyPlaying
                      ? 'border-red-500 bg-red-500/30 shadow-lg scale-110'
                      : isSelected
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
                  onClick={() => handleNoteClick(note, noteIndex)}
                  title={`${note.note_name} - ${note.duration} note ${onNoteClickForPlayback ? '(Click to start playback here)' : ''}`}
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