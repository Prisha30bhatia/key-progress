import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Music, Users, GraduationCap } from "lucide-react";

export const RoleSelection = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleRoleSelection = async (role: 'teacher' | 'student') => {
    setLoading(true);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No user found");

      // Create or update profile - check if profile already exists
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id, role')
        .eq('user_id', user.id)
        .single();

      let profileError = null;
      
      if (existingProfile) {
        // Update existing profile
        const { error } = await supabase
          .from('profiles')
          .update({ role: role })
          .eq('user_id', user.id);
        profileError = error;
      } else {
        // Create new profile
        const { error } = await supabase
          .from('profiles')
          .insert({
            user_id: user.id,
            email: user.email!,
            full_name: user.user_metadata?.full_name || '',
            role: role,
          });
        profileError = error;
      }

      if (profileError) throw profileError;

      if (role === 'teacher') {
        // Create a default class for the teacher
        const { data: classData, error: classError } = await supabase
          .from('classes')
          .insert({
            teacher_id: user.id,
            class_name: 'My Piano Class',
            class_code: await generateUniqueClassCode(),
          })
          .select()
          .single();

        if (classError) throw classError;

        navigate('/teacher-dashboard');
      } else {
        navigate('/join-class');
      }

      toast({
        title: "Profile created successfully",
        description: `Welcome to Zenshin Practice as a ${role}!`,
      });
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

  const generateUniqueClassCode = async (): Promise<string> => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    let isUnique = false;

    while (!isUnique) {
      code = '';
      for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }

      const { data } = await supabase
        .from('classes')
        .select('id')
        .eq('class_code', code)
        .single();

      if (!data) isUnique = true;
    }

    return code;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background flex items-center justify-center p-4">
      <div className="w-full max-w-4xl space-y-8">
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-2">
            <Music className="h-12 w-12 text-music-primary" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-music-primary to-music-secondary bg-clip-text text-transparent">
              Zenshin Practice
            </h1>
          </div>
          <h2 className="text-3xl font-bold">Choose Your Role</h2>
          <p className="text-xl text-muted-foreground">
            Are you a teacher looking to monitor students or a student ready to practice?
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <Card className="cursor-pointer transition-all hover:shadow-lg hover:scale-105">
            <CardHeader className="text-center space-y-4">
              <div className="mx-auto w-16 h-16 bg-gradient-to-br from-music-primary to-music-secondary rounded-full flex items-center justify-center">
                <Users className="h-8 w-8 text-white" />
              </div>
              <CardTitle className="text-2xl">I'm a Teacher</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-center text-muted-foreground">
                Monitor your students' practice sessions, provide feedback, and track their progress from anywhere.
              </p>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-music-primary rounded-full" />
                  Create and manage classes
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-music-primary rounded-full" />
                  Review student recordings
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-music-primary rounded-full" />
                  Provide detailed feedback
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-music-primary rounded-full" />
                  Track progress analytics
                </li>
              </ul>
              <Button
                onClick={() => handleRoleSelection('teacher')}
                className="w-full"
                variant="hero"
                disabled={loading}
              >
                {loading ? "Setting up..." : "Continue as Teacher"}
              </Button>
            </CardContent>
          </Card>

          <Card className="cursor-pointer transition-all hover:shadow-lg hover:scale-105">
            <CardHeader className="text-center space-y-4">
              <div className="mx-auto w-16 h-16 bg-gradient-to-br from-music-accent to-music-warm rounded-full flex items-center justify-center">
                <GraduationCap className="h-8 w-8 text-white" />
              </div>
              <CardTitle className="text-2xl">I'm a Student</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-center text-muted-foreground">
                Upload your practice recordings, receive feedback from your teacher, and track your improvement.
              </p>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-music-accent rounded-full" />
                  Join your teacher's class
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-music-accent rounded-full" />
                  Upload practice recordings
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-music-accent rounded-full" />
                  Receive personalized feedback
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-music-accent rounded-full" />
                  View your progress
                </li>
              </ul>
              <Button
                onClick={() => handleRoleSelection('student')}
                className="w-full"
                variant="accent"
                disabled={loading}
              >
                {loading ? "Setting up..." : "Continue as Student"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};