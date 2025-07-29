import { Button } from "@/components/ui/button";
import { Play, Users, Upload } from "lucide-react";
import { useNavigate } from "react-router-dom";
import heroImage from "@/assets/piano-hero.jpg";

export const Hero = () => {
  const navigate = useNavigate();
  
  return (
    <section className="pt-20 pb-16 bg-gradient-to-br from-background via-secondary/30 to-background">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="space-y-4">
              <h2 className="text-5xl lg:text-6xl font-bold leading-tight">
                Monitor Student Practice
                <span className="block bg-gradient-to-r from-music-primary via-music-secondary to-music-accent bg-clip-text text-transparent">
                  From Anywhere
                </span>
              </h2>
              <p className="text-xl text-muted-foreground leading-relaxed">
                Empower piano teachers to monitor student practice sessions from home. 
                Students upload recordings, teachers provide feedback, and progress is tracked seamlessly.
              </p>
            </div>
            
            <div className="flex flex-wrap gap-4">
              <Button variant="hero" size="lg" className="gap-2" onClick={() => navigate('/auth?mode=signin')}>
                <Play className="h-5 w-5" />
                Teacher Dashboard
              </Button>
              <Button variant="accent" size="lg" className="gap-2" onClick={() => navigate('/auth?mode=signup')}>
                <Upload className="h-5 w-5" />
                Student Portal
              </Button>
            </div>
            
            <div className="flex items-center gap-8 pt-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-music-primary">500+</div>
                <div className="text-sm text-muted-foreground">Teachers</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-music-primary">10K+</div>
                <div className="text-sm text-muted-foreground">Students</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-music-primary">50K+</div>
                <div className="text-sm text-muted-foreground">Lessons</div>
              </div>
            </div>
          </div>
          
          <div className="relative">
            <div className="relative overflow-hidden rounded-2xl shadow-2xl">
              <img 
                src={heroImage} 
                alt="Piano learning platform" 
                className="w-full h-auto object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-music-primary/20 to-transparent" />
            </div>
            
            {/* Floating cards */}
            <div className="absolute -top-4 -right-4 bg-white rounded-lg shadow-lg p-4 animate-pulse">
              <Upload className="h-6 w-6 text-music-accent mb-2" />
              <div className="text-sm font-medium">Upload Sheet Music</div>
            </div>
            
            <div className="absolute -bottom-4 -left-4 bg-white rounded-lg shadow-lg p-4 animate-pulse delay-1000">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-ping" />
                <div className="text-sm font-medium">Live Progress</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};