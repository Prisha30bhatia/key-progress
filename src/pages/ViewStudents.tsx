import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Music, ArrowLeft, Users } from "lucide-react";

interface Student {
  id: string;
  student_id: string;
  joined_at: string;
  profiles: {
    full_name: string | null;
    email: string;
  } | null;
}

interface ClassInfo {
  id: string;
  class_name: string;
  class_code: string;
}

export const ViewStudents = () => {
  const { classId } = useParams();
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [classInfo, setClassInfo] = useState<ClassInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (classId) {
      loadClassAndStudents();
    }
  }, [classId]);

  const loadClassAndStudents = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }

      // Load class information
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .select('id, class_name, class_code')
        .eq('id', classId)
        .eq('teacher_id', user.id)
        .single();

      if (classError) throw classError;
      setClassInfo(classData);

      // Load students in this class
      const { data: studentsData, error: studentsError } = await supabase
        .from('student_classes')
        .select('id, student_id, joined_at')
        .eq('class_id', classId)
        .order('joined_at', { ascending: false });

      if (studentsError) throw studentsError;

      // Get student profiles separately
      if (studentsData && studentsData.length > 0) {
        const studentIds = studentsData.map(s => s.student_id);
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, full_name, email')
          .in('user_id', studentIds);

        if (profilesError) throw profilesError;

        // Combine the data
        const studentsWithProfiles = studentsData.map(student => ({
          ...student,
          profiles: profilesData?.find(p => p.user_id === student.student_id) || null
        }));

        setStudents(studentsWithProfiles);
      } else {
        setStudents([]);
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background flex items-center justify-center">
        <div className="text-center">
          <Music className="h-12 w-12 text-music-primary mx-auto mb-4 animate-pulse" />
          <p>Loading students...</p>
        </div>
      </div>
    );
  }

  if (!classInfo) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background flex items-center justify-center">
        <div className="text-center">
          <p>Class not found</p>
          <Button onClick={() => navigate('/teacher-dashboard')} className="mt-4">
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
          <div className="flex items-center gap-2">
            <Music className="h-8 w-8 text-music-primary" />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-music-primary to-music-secondary bg-clip-text text-transparent">
              Zenshin Practice
            </h1>
          </div>
          <Button 
            onClick={() => navigate('/teacher-dashboard')} 
            variant="ghost" 
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Students in {classInfo.class_name}</h2>
          <p className="text-muted-foreground">
            Class Code: <code className="bg-secondary px-2 py-1 rounded">{classInfo.class_code}</code>
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Students ({students.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {students.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No students yet</h3>
                <p className="text-muted-foreground">
                  Students will appear here once they join your class using the class code.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Joined Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((student) => (
                    <TableRow 
                      key={student.id} 
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => navigate(`/student-profile/${classId}/${student.student_id}`)}
                    >
                      <TableCell className="font-medium">
                        {student.profiles?.full_name || 'N/A'}
                      </TableCell>
                      <TableCell>{student.profiles?.email || 'N/A'}</TableCell>
                      <TableCell>{formatDate(student.joined_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};