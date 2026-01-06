import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { 
  Users, 
  Upload, 
  BarChart3, 
  MessageSquare, 
  Music, 
  FileText,
  Clock,
  CheckCircle
} from "lucide-react";

const features = [
  {
    icon: Users,
    title: "Class Management",
    description: "Create classes, invite students with unique codes, and organize your teaching in one place."
  },
  {
    icon: Upload,
    title: "Sheet Music Upload",
    description: "Upload sheet music and assign pieces to individual students or entire classes."
  },
  {
    icon: BarChart3,
    title: "Progress Tracking",
    description: "Monitor student practice sessions, view analytics, and track improvement over time."
  },
  {
    icon: MessageSquare,
    title: "Direct Messaging",
    description: "Communicate with students directly through the platform to provide feedback and guidance."
  },
  {
    icon: FileText,
    title: "Assignment Management",
    description: "Create and manage assignments with due dates, difficulty levels, and detailed notes."
  },
  {
    icon: Clock,
    title: "Practice Monitoring",
    description: "See how long students practice, what pieces they're working on, and their session history."
  }
];

const ForTeachers = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 pt-24 pb-16">
        {/* Hero Section */}
        <section className="container mx-auto px-4 text-center mb-16">
          <div className="max-w-3xl mx-auto">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-music-primary to-music-secondary flex items-center justify-center">
              <Music className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              Empower Your Piano Teaching
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Zenshin Practice gives you the tools to manage students, assign music, 
              and track progress—all in one intuitive platform.
            </p>
            <Button variant="hero" size="lg" onClick={() => navigate('/auth?mode=signup')}>
              Start Teaching with Zenshin
            </Button>
          </div>
        </section>

        {/* Features Grid */}
        <section className="container mx-auto px-4 mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">What You Can Do</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="border-0 bg-card/60 backdrop-blur-sm hover:shadow-lg transition-all duration-300">
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-secondary to-secondary/50 flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-music-primary" />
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
          <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>
          <div className="max-w-2xl mx-auto space-y-6">
            {[
              "Sign up and create your teacher account",
              "Create a class and share the unique code with your students",
              "Upload sheet music and create assignments",
              "Students practice with interactive tools and feedback",
              "Monitor progress and communicate through the platform"
            ].map((step, index) => (
              <div key={index} className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-music-primary flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-white" />
                </div>
                <p className="text-lg pt-1">{step}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section className="container mx-auto px-4 text-center">
          <Card className="max-w-xl mx-auto border-0 bg-gradient-to-br from-music-primary/10 to-music-secondary/10">
            <CardContent className="p-12">
              <h2 className="text-2xl font-bold mb-4">Ready to Transform Your Teaching?</h2>
              <p className="text-muted-foreground mb-6">
                Join teachers who are using Zenshin Practice to enhance their piano instruction.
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

export default ForTeachers;
