import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Music, Upload, LogOut, Clock, Award, Plus } from "lucide-react";
import { PracticeGraph } from "@/components/PracticeGraph";
import { PracticeLog } from "@/components/PracticeLog";

interface Class {
  id: string;
  class_name: string;
  class_code: string;
  teacher_id: string;
}

export const StudentDashboard = () => {
  const [enrolledClasses, setEnrolledClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    loadEnrolledClasses();
  }, []);

  const loadEnrolledClasses = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }

      // Get the student's enrolled class IDs first
      const { data: enrollments, error: enrollmentError } = await supabase
        .from('student_classes')
        .select('class_id')
        .eq('student_id', user.id);

      if (enrollmentError) throw enrollmentError;

      if (!enrollments || enrollments.length === 0) {
        setEnrolledClasses([]);
        return;
      }

      // Get the class details
      const classIds = enrollments.map(e => e.class_id);
      const { data: classesData, error: classesError } = await supabase
        .from('classes')
        .select('id, class_name, class_code, teacher_id')
        .in('id', classIds);

      if (classesError) throw classesError;

      setEnrolledClasses(classesData || []);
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

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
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
          <h2 className="text-3xl font-bold mb-2">Student Dashboard</h2>
          <p className="text-muted-foreground">
            Upload practice recordings and track your progress
          </p>
        </div>

        {enrolledClasses.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Music className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No classes joined yet</h3>
              <p className="text-muted-foreground mb-4">
                Ask your teacher for a class code to get started
              </p>
              <Button onClick={() => navigate('/join-class')} className="gap-2">
                <Upload className="h-4 w-4" />
                Join a Class
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            <div className="grid md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-6 text-center">
                  <Clock className="h-8 w-8 text-music-primary mx-auto mb-2" />
                  <div className="text-2xl font-bold">0</div>
                  <div className="text-sm text-muted-foreground">Practice Sessions</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 text-center">
                  <Upload className="h-8 w-8 text-music-accent mx-auto mb-2" />
                  <div className="text-2xl font-bold">0</div>
                  <div className="text-sm text-muted-foreground">Minutes Practiced This Week</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 text-center">
                  <Award className="h-8 w-8 text-music-warm mx-auto mb-2" />
                  <div className="text-2xl font-bold">0</div>
                  <div className="text-sm text-muted-foreground">Minutes Practiced Total</div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold">Your Classes</h3>
                <Button onClick={() => navigate('/join-class')} variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Join Class
                </Button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {enrolledClasses.map((cls) => (
                  <Card key={cls.id} className="hover:shadow-lg transition-shadow aspect-square flex flex-col max-w-[200px]">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        {cls.class_name}
                        <Badge variant="outline">{cls.class_code}</Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col justify-end">
                      <Button 
                        className="w-full" 
                        variant="outline"
                        onClick={() => navigate(`/class/${cls.id}`)}
                      >
                        View Class
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <PracticeGraph 
                classIds={enrolledClasses.map(c => c.id)}
                title="Your Practice Over Time"
              />
              <PracticeLog 
                classIds={enrolledClasses.map(c => c.id)}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};