import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Music, Users, BookOpen, BarChart3 } from "lucide-react";

export const Navigation = () => {
  const navigate = useNavigate();
  
  return (
    <nav className="fixed top-0 w-full bg-white/95 backdrop-blur-sm border-b border-border z-50">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2 cursor-pointer">
          <Music className="h-8 w-8 text-music-primary" />
          <h1 className="text-2xl font-bold bg-gradient-to-r from-music-primary to-music-secondary bg-clip-text text-transparent">
            Zenshin Practice
          </h1>
        </a>
        
        <div className="hidden md:flex items-center gap-8">
          <a href="/features" className="text-foreground hover:text-music-primary transition-colors">
            Features
          </a>
          <a href="/for-teachers" className="text-foreground hover:text-music-primary transition-colors">
            For Teachers
          </a>
          <a href="/for-students" className="text-foreground hover:text-music-primary transition-colors">
            For Students
          </a>
          <a href="/pricing" className="text-foreground hover:text-music-primary transition-colors">
            Pricing
          </a>
        </div>
        
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate('/auth?mode=signin')}>Sign In</Button>
          <Button variant="hero" onClick={() => navigate('/auth?mode=signup')}>Get Started</Button>
        </div>
      </div>
    </nav>
  );
};