import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { 
  Upload, 
  Music, 
  FileImage, 
  FileAudio,
  CheckCircle,
  XCircle,
  Loader2,
  Eye,
  Mic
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
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'processing':
        return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
      default:
        return <Loader2 className="h-4 w-4 text-gray-400" />;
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
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Upload Music Files
            </CardTitle>
            <Button variant="outline" className="gap-2">
              <Mic className="h-4 w-4" />
              Record Practice
            </Button>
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