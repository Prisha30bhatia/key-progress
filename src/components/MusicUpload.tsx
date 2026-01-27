import { useState, useCallback, useRef, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { 
  Upload, 
  Music, 
  FileImage, 
  FileAudio,
  CheckCircle,
  XCircle,
  Loader2,
  Eye,
  Mic,
  Square,
  Play,
  RotateCcw,
  Send
} from "lucide-react";

interface MusicUpload {
  id: string;
  file_type: string;
  filename: string;
  file_size: number;
  upload_type: string;
  analysis_status: string;
  created_at: string;
  file_url?: string;
  analysis_data?: any;
}

interface MusicUploadProps {
  assignmentId: string;
  userRole: 'teacher' | 'student';
  onUploadComplete?: () => void;
  onViewNotes?: (upload: MusicUpload) => void;
}

export const MusicUpload = ({ 
  assignmentId, 
  userRole, 
  onUploadComplete,
  onViewNotes 
}: MusicUploadProps) => {
  const { toast } = useToast();
  const [uploads, setUploads] = useState<MusicUpload[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  // Recording state
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [pendingRecording, setPendingRecording] = useState<{ blob: Blob; duration: number } | null>(null);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const startCountdown = async () => {
    try {
      // Request microphone permission first
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Start countdown
      setCountdown(3);
      
      const countdownInterval = setInterval(() => {
        setCountdown(prev => {
          if (prev === null) return null;
          if (prev <= 1) {
            clearInterval(countdownInterval);
            startRecording(stream);
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error) {
      toast({
        title: "Microphone access denied",
        description: "Please allow microphone access to record practice sessions",
        variant: "destructive",
      });
    }
  };

  const startRecording = (stream: MediaStream) => {
    audioChunksRef.current = [];
    const mediaRecorder = new MediaRecorder(stream);
    mediaRecorderRef.current = mediaRecorder;
    
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunksRef.current.push(event.data);
      }
    };
    
    mediaRecorder.onstop = () => {
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      // Store pending recording for approval instead of immediate upload
      setPendingRecording({ blob: audioBlob, duration: recordingTime });
      setShowApprovalDialog(true);
      stream.getTracks().forEach(track => track.stop());
    };
    
    mediaRecorder.start();
    setIsRecording(true);
    setRecordingTime(0);
    
    // Start timer
    recordingTimerRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setIsRecording(false);
  };

  const approveRecording = () => {
    if (!pendingRecording) return;
    
    const timestamp = Date.now();
    const filename = `practice-recording-${new Date().toISOString().slice(0, 10)}.webm`;
    
    const mockUpload: MusicUpload = {
      id: `recording-${timestamp}`,
      file_type: 'audio',
      filename: filename,
      file_size: pendingRecording.blob.size,
      upload_type: userRole,
      analysis_status: 'completed',
      created_at: new Date().toISOString(),
      file_url: URL.createObjectURL(pendingRecording.blob)
    };
    
    setUploads(prev => [mockUpload, ...prev]);
    
    toast({
      title: "Recording submitted",
      description: `Practice recording (${formatTime(pendingRecording.duration)}) sent to teacher`,
    });
    
    setPendingRecording(null);
    setShowApprovalDialog(false);
    setRecordingTime(0);
    onUploadComplete?.();
  };

  const discardRecording = () => {
    if (pendingRecording?.blob) {
      URL.revokeObjectURL(URL.createObjectURL(pendingRecording.blob));
    }
    setPendingRecording(null);
    setShowApprovalDialog(false);
    setRecordingTime(0);
    toast({
      title: "Recording discarded",
      description: "You can try recording again",
    });
  };

  const retryRecording = () => {
    discardRecording();
    // Small delay before starting new recording
    setTimeout(() => {
      startCountdown();
    }, 100);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    const maxSize = 50 * 1024 * 1024; // 50MB

    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Please upload a file smaller than 50MB",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      // Determine file type
      const fileType = getFileType(file);
      
      // Create unique filename
      const timestamp = Date.now();

      setUploadProgress(25);

      // Simulate upload process
      await new Promise(resolve => setTimeout(resolve, 1000));
      setUploadProgress(60);

      // Create mock upload for demonstration
      const mockUpload: MusicUpload = {
        id: `upload-${timestamp}`,
        file_type: fileType,
        filename: file.name,
        file_size: file.size,
        upload_type: userRole,
        analysis_status: fileType === 'sheet_music' ? 'completed' : 'completed',
        created_at: new Date().toISOString(),
        file_url: URL.createObjectURL(file)
      };

      setUploads(prev => [mockUpload, ...prev]);
      setUploadProgress(80);

      // Simulate analysis for sheet music
      if (fileType === 'sheet_music') {
        setTimeout(() => {
          setUploads(prev => prev.map(upload => 
            upload.id === mockUpload.id 
              ? { ...upload, analysis_status: 'completed' }
              : upload
          ));
        }, 2000);
      }

      setUploadProgress(100);
      
      toast({
        title: "Upload successful",
        description: fileType === 'sheet_music' 
          ? "Sheet music uploaded and analysis completed" 
          : "Audio file uploaded successfully",
      });

      onUploadComplete?.();

    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  }, [assignmentId, userRole, toast, onUploadComplete]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.bmp'],
      'audio/*': ['.mp3', '.wav', '.m4a', '.aac'],
      'application/pdf': ['.pdf']
    },
    maxFiles: 1
  });

  const getFileType = (file: File): string => {
    if (file.type.startsWith('image/') || file.type === 'application/pdf') {
      return 'sheet_music';
    } else if (file.type.startsWith('audio/')) {
      return 'audio';
    }
    return 'other';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-music-success" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-destructive" />;
      case 'processing':
        return <Loader2 className="h-4 w-4 text-music-primary animate-spin" />;
      default:
        return <Loader2 className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getFileIcon = (fileType: string) => {
    switch (fileType) {
      case 'sheet_music':
        return <FileImage className="h-4 w-4" />;
      case 'audio':
        return <FileAudio className="h-4 w-4" />;
      default:
        return <Music className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Countdown Overlay */}
      {countdown !== null && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="text-center">
            <div className="text-9xl font-bold text-music-primary animate-pulse">
              {countdown}
            </div>
            <p className="text-xl text-muted-foreground mt-4">Get ready to record...</p>
          </div>
        </div>
      )}

      {/* Recording Approval Dialog */}
      <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mic className="h-5 w-5 text-music-primary" />
              Review Your Recording
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              Listen to your recording before submitting it to your teacher.
            </p>
            
            {pendingRecording && (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <FileAudio className="h-4 w-4 text-music-primary" />
                    <span className="text-sm font-medium">
                      Duration: {formatTime(pendingRecording.duration)}
                    </span>
                  </div>
                  <Badge variant="outline">
                    {(pendingRecording.blob.size / 1024 / 1024).toFixed(2)} MB
                  </Badge>
                </div>
                
                <audio 
                  ref={audioPreviewRef}
                  src={URL.createObjectURL(pendingRecording.blob)} 
                  controls 
                  className="w-full"
                />
              </div>
            )}
          </div>
          
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button 
              variant="outline" 
              onClick={discardRecording}
              className="gap-2"
            >
              <XCircle className="h-4 w-4" />
              Discard
            </Button>
            <Button 
              variant="secondary" 
              onClick={retryRecording}
              className="gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Record Again
            </Button>
            <Button 
              onClick={approveRecording}
              className="gap-2"
            >
              <Send className="h-4 w-4" />
              Submit to Teacher
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Upload Music Files
            </CardTitle>
            {isRecording ? (
              <Button 
                variant="destructive" 
                className="gap-2"
                onClick={stopRecording}
              >
                <Square className="h-4 w-4" />
                Stop Recording ({formatTime(recordingTime)})
              </Button>
            ) : (
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={startCountdown}
                disabled={countdown !== null}
              >
                <Mic className="h-4 w-4" />
                Record Practice
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isDragActive
                ? 'border-music-primary bg-music-primary/5'
                : 'border-muted-foreground/25 hover:border-music-primary/50'
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            {isDragActive ? (
              <p className="text-lg font-medium">Drop the file here...</p>
            ) : (
              <div>
                <p className="text-lg font-medium mb-2">
                  Drag & drop a music file here, or click to select
                </p>
                <p className="text-sm text-muted-foreground">
                  Supported: Sheet music (PNG, JPG, PDF) • Audio (MP3, WAV, M4A)
                </p>
              </div>
            )}
          </div>

          {loading && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Uploading...</span>
                <span className="text-sm text-muted-foreground">{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} className="w-full" />
            </div>
          )}
        </CardContent>
      </Card>

      {uploads.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Uploaded Files</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {uploads.map((upload) => (
                <div
                  key={upload.id}
                  className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    {getFileIcon(upload.file_type)}
                    <div>
                      <p className="font-medium">{upload.filename}</p>
                      <p className="text-sm text-muted-foreground">
                        {(upload.file_size / 1024 / 1024).toFixed(1)} MB • {upload.upload_type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {upload.file_type.replace('_', ' ')}
                    </Badge>
                    <div className="flex items-center gap-1">
                      {getStatusIcon(upload.analysis_status)}
                      <span className="text-sm capitalize">
                        {upload.analysis_status}
                      </span>
                    </div>
                    {upload.file_type === 'sheet_music' && upload.analysis_status === 'completed' && (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => onViewNotes?.(upload)}
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        View Notes
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};