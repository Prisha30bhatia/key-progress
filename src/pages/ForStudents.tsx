import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { 
  Music, 
  Play, 
  BarChart3, 
  MessageSquare, 
  BookOpen,
  Headphones,
  Target,
  CheckCircle
} from "lucide-react";

const features = [
  {
    icon: BookOpen,
    title: "Access Sheet Music",
    description: "View all your assigned pieces in one place, organized by class and due date."
  },
  {
    icon: Play,
    title: "Interactive Practice",
    description: "Practice with our interactive piano that highlights notes and provides real-time feedback."
  },
  {
    icon: Headphones,
    title: "Audio Playback",
    description: "Listen to how pieces should sound to help you learn rhythm and melody."
  },
  {
    icon: BarChart3,
    title: "Track Your Progress",
    description: "See your practice history, track improvement, and celebrate your achievements."
  },
  {
    icon: MessageSquare,
    title: "Connect with Teachers",
    description: "Message your teacher directly for guidance, feedback, and support."
  },
  {
    icon: Target,
    title: "Stay Organized",
    description: "Keep track of assignments, due dates, and practice goals all in one dashboard."
  }
];

const ForStudents = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 pt-24 pb-16">
        {/* Hero Section */}
        <section className="container mx-auto px-4 text-center mb-16">
          <div className="max-w-3xl mx-auto">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-music-secondary to-music-accent flex items-center justify-center">
              <Music className="w-10 h-10 text-black" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              Learn Piano Your Way
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Practice smarter with interactive tools, track your progress, 
              and stay connected with your teacher—all in one place.
            </p>
            <Button variant="hero" size="lg" onClick={() => navigate('/auth?mode=signup')}>
              Start Learning Today
            </Button>
          </div>
        </section>

        {/* Features Grid */}
        <section className="container mx-auto px-4 mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">How Zenshin Helps You Learn</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="border-0 bg-card/60 backdrop-blur-sm hover:shadow-lg transition-all duration-300">
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-secondary to-secondary/50 flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-music-secondary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="container mx-auto px-4 mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">Getting Started is Easy</h2>
          <div className="max-w-2xl mx-auto space-y-6">
            {[
              "Sign up and create your student account",
              "Join your teacher's class using the unique code they provide",
              "View your assigned sheet music and practice materials",
              "Practice with interactive tools and track your sessions",
              "Message your teacher for feedback and support"
            ].map((step, index) => (
              <div key={index} className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-music-secondary flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-black" />
                </div>
                <p className="text-lg pt-1">{step}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section className="container mx-auto px-4 text-center">
          <Card className="max-w-xl mx-auto border-0 bg-gradient-to-br from-music-secondary/10 to-music-accent/10">
            <CardContent className="p-12">
              <h2 className="text-2xl font-bold mb-4">Ready to Start Your Musical Journey?</h2>
              <p className="text-muted-foreground mb-6">
                Join students who are improving their piano skills with Zenshin Practice.
              </p>
              <Button variant="hero" size="lg" onClick={() => navigate('/auth?mode=signup')}>
                Get Started Free
              </Button>
            </CardContent>
          </Card>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default ForStudents;
