import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Music, Users, ArrowLeft } from "lucide-react";

export const JoinClass = () => {
  const [classCode, setClassCode] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No user found");

      // Find the class by code
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .select('id, class_name, teacher_id')
        .eq('class_code', classCode.toUpperCase())
        .single();

      if (classError || !classData) {
        throw new Error("Invalid class code. Please check and try again.");
      }

      // Check if student is already enrolled
      const { data: existingEnrollment } = await supabase
        .from('student_classes')
        .select('id')
        .eq('student_id', user.id)
        .eq('class_id', classData.id)
        .single();

      if (existingEnrollment) {
        throw new Error("You are already enrolled in this class.");
      }

      // Enroll the student in the class
      const { error: enrollError } = await supabase
        .from('student_classes')
        .insert({
          student_id: user.id,
          class_id: classData.id,
        });

      if (enrollError) throw enrollError;

      toast({
        title: "Successfully joined class!",
        description: `Welcome to ${classData.class_name}`,
      });

      navigate('/student-dashboard');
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-background flex items-center justify-center p-4">
      <div className="w-full max-w-md relative">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/student-dashboard')}
          className="absolute -top-16 left-0 gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>
        
        <Card className="w-full">
        <CardHeader className="text-center space-y-4">
          <div className="flex items-center justify-center gap-2">
            <Music className="h-8 w-8 text-music-primary" />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-music-primary to-music-secondary bg-clip-text text-transparent">
              Zenshin Practice
            </h1>
          </div>
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-music-accent to-music-warm rounded-full flex items-center justify-center">
            <Users className="h-8 w-8 text-white" />
          </div>
          <CardTitle className="text-2xl">Join Your Class</CardTitle>
          <p className="text-muted-foreground">
            Enter the class code provided by your teacher to join their class.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleJoinClass} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="classCode">Class Code</Label>
              <Input
                id="classCode"
                type="text"
                value={classCode}
                onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                placeholder="Enter 6-character code"
                maxLength={6}
                required
                disabled={loading}
                className="text-center text-2xl tracking-widest font-mono"
              />
              <p className="text-sm text-muted-foreground">
                Ask your teacher for the 6-character class code
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={loading || classCode.length !== 6}>
              {loading ? "Joining..." : "Join Class"}
            </Button>
          </form>
        </CardContent>
        </Card>
      </div>
    </div>
  );
};