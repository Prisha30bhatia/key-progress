import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UserPlus, Upload, Play, BarChart3, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

const steps = [
  {
    icon: UserPlus,
    title: "Create Your Account",
    description: "Sign up as a teacher or student and set up your profile in minutes.",
    color: "text-music-primary"
  },
  {
    icon: Upload,
    title: "Upload Sheet Music",
    description: "Teachers upload lesson materials and students receive instant access.",
    color: "text-music-secondary"
  },
  {
    icon: Play,
    title: "Start Learning",
    description: "Students practice with our interactive piano and receive real-time feedback.",
    color: "text-music-accent"
  },
  {
    icon: BarChart3,
    title: "Track Progress",
    description: "Monitor improvement with detailed analytics and progress reports.",
    color: "text-music-warm"
  }
];

export const HowItWorks = () => {
  const navigate = useNavigate();
  
  return (
    <section id="how-it-works" className="py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">
            How It Works
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Get started with Zenshin Practice in four simple steps
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              <Card className="text-center h-full hover:shadow-lg transition-all duration-300 border-0 bg-card/60 backdrop-blur-sm">
                <CardContent className="p-8">
                  <div className="relative mb-6">
                    <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-secondary to-secondary/50 flex items-center justify-center mb-4">
                      <step.icon className={`w-8 h-8 ${step.color}`} />
                    </div>
                    <div className="absolute -top-2 -right-2 w-8 h-8 bg-music-accent text-black rounded-full flex items-center justify-center text-sm font-bold">
                      {index + 1}
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold mb-3">{step.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {step.description}
                  </p>
                </CardContent>
              </Card>
              
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                  <ArrowRight className="w-6 h-6 text-music-primary" />
                </div>
              )}
            </div>
          ))}
        </div>
        
        <div className="text-center mt-12">
          <Button variant="hero" size="lg" onClick={() => navigate('/auth?mode=signup')}>
            Get Started Now
          </Button>
        </div>
      </div>
    </section>
  );
};