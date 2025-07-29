import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Music, Users, Copy, LogOut, Plus, Trash2, BookOpen } from "lucide-react";
import { AssignmentManager } from "@/components/AssignmentManager";

interface Class {
  id: string;
  class_name: string;
  class_code: string;
  created_at: string;
  student_count: number;
}

export const TeacherDashboard = () => {
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClassForAssignments, setSelectedClassForAssignments] = useState<Class | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    loadClasses();
    
    // Set up real-time listener for classes
    const channel = supabase
      .channel('classes-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'classes'
        },
        (payload) => {
          // Add the new class to the list immediately
          const newClass = {
            ...payload.new,
            student_count: 0 // New classes start with 0 students
          } as Class;
          setClasses(prev => [newClass, ...prev]);
          
          toast({
            title: "Class created!",
            description: `${newClass.class_name} has been created`,
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'classes'
        },
        () => {
          // Reload classes when any class is updated
          loadClasses();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadClasses = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }

      const { data: classesData, error } = await supabase
        .from('classes')
        .select(`
          id,
          class_name,
          class_code,
          created_at,
          student_classes(*)
        `)
        .eq('teacher_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedClasses = classesData?.map(cls => ({
        ...cls,
        student_count: Array.isArray(cls.student_classes) ? cls.student_classes.length : 0
      })) || [];

      setClasses(formattedClasses);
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

  const copyClassCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({
      title: "Copied!",
      description: "Class code copied to clipboard",
    });
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const createNewClass = () => {
    navigate('/create-class');
  };

  const deleteClass = async (classId: string, className: string) => {
    try {
      const { error } = await supabase
        .from('classes')
        .delete()
        .eq('id', classId);

      if (error) throw error;

      // Remove from local state
      setClasses(prev => prev.filter(cls => cls.id !== classId));
      
      toast({
        title: "Class deleted",
        description: `${className} has been deleted`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };


  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background flex items-center justify-center">
        <div className="text-center">
          <Music className="h-12 w-12 text-music-primary mx-auto mb-4 animate-pulse" />
          <p>Loading your dashboard...</p>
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
          <Button onClick={handleSignOut} variant="ghost" className="gap-2">
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Teacher Dashboard</h2>
          <p className="text-muted-foreground">
            Manage your classes and monitor student progress
          </p>
        </div>

        <div className="grid gap-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold">Your Classes</h3>
            <Button onClick={createNewClass} className="gap-2">
              <Plus className="h-4 w-4" />
              Create New Class
            </Button>
          </div>

          {classes.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No classes yet</h3>
                <p className="text-muted-foreground mb-4">
                  Create your first class to start monitoring student practice sessions
                </p>
                <Button onClick={createNewClass} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Your First Class
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {classes.map((cls) => (
                <Card key={cls.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      {cls.class_name}
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{cls.student_count} students</Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteClass(cls.id, cls.class_name)}
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Class Code</p>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 bg-secondary px-3 py-2 rounded font-mono text-lg tracking-widest">
                          {cls.class_code}
                        </code>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyClassCode(cls.class_code)}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Button 
                        className="w-full" 
                        variant="outline"
                        onClick={() => navigate(`/view-students/${cls.id}`)}
                      >
                        View Students
                      </Button>
                      <Button 
                        className="w-full"
                        onClick={() => setSelectedClassForAssignments(cls)}
                        variant="outline"
                      >
                        <BookOpen className="h-4 w-4 mr-2" />
                        Manage Assignments
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          
          {selectedClassForAssignments && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold">Assignment Management</h3>
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedClassForAssignments(null)}
                >
                  Close
                </Button>
              </div>
              <AssignmentManager 
                classId={selectedClassForAssignments.id}
                className={selectedClassForAssignments.class_name}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
};