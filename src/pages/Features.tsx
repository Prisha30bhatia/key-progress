import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { 
  Music, 
  Upload, 
  Play, 
  BarChart3, 
  MessageSquare, 
  Users,
  FileText,
  Clock,
  Shield,
  Smartphone,
  Zap,
  Heart
} from "lucide-react";

const features = [
  {
    icon: Users,
    title: "Class Management",
    description: "Create and manage multiple classes with unique join codes. Organize students and track their progress effortlessly.",
    category: "Organization"
  },
  {
    icon: Upload,
    title: "Sheet Music Upload",
    description: "Upload PDF sheet music and assign pieces to students or entire classes with just a few clicks.",
    category: "Content"
  },
  {
    icon: Play,
    title: "Interactive Practice",
    description: "Students practice with an interactive piano that provides visual guidance and real-time feedback.",
    category: "Learning"
  },
  {
    icon: BarChart3,
    title: "Progress Analytics",
    description: "Track practice sessions, view detailed analytics, and monitor improvement over time with visual charts.",
    category: "Insights"
  },
  {
    icon: MessageSquare,
    title: "Direct Messaging",
    description: "Teachers and students can communicate directly through the platform for feedback and support.",
    category: "Communication"
  },
  {
    icon: FileText,
    title: "Assignment Management",
    description: "Create assignments with due dates, difficulty levels, and detailed notes for structured learning.",
    category: "Organization"
  },
  {
    icon: Clock,
    title: "Practice Tracking",
    description: "Automatic logging of practice sessions with duration, pieces practiced, and session history.",
    category: "Insights"
  },
  {
    icon: Shield,
    title: "Secure Platform",
    description: "Your data is protected with industry-standard security. Private classes and secure communications.",
    category: "Security"
  },
  {
    icon: Smartphone,
    title: "Responsive Design",
    description: "Access Zenshin Practice from any device—desktop, tablet, or mobile phone.",
    category: "Accessibility"
  },
  {
    icon: Zap,
    title: "Real-time Updates",
    description: "Instant notifications for new assignments, messages, and feedback from teachers.",
    category: "Communication"
  },
  {
    icon: Heart,
    title: "Student-Focused",
    description: "Designed with students in mind—intuitive interface that makes learning piano enjoyable.",
    category: "Learning"
  },
  {
    icon: Music,
    title: "Audio Playback",
    description: "Listen to how pieces should sound to help with rhythm, tempo, and musical interpretation.",
    category: "Learning"
  }
];

const Features = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 pt-24 pb-16">
        {/* Hero Section */}
        <section className="container mx-auto px-4 text-center mb-16">
          <div className="max-w-3xl mx-auto">
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              Everything You Need to Teach & Learn Piano
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Zenshin Practice combines powerful tools for teachers with an engaging 
              learning experience for students—all in one platform.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button variant="hero" size="lg" onClick={() => navigate('/for-teachers')}>
                For Teachers
              </Button>
              <Button variant="outline" size="lg" onClick={() => navigate('/for-students')}>
                For Students
              </Button>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="container mx-auto px-4 mb-16">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="border-0 bg-card/60 backdrop-blur-sm hover:shadow-lg transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-music-primary/20 to-music-secondary/20 flex items-center justify-center flex-shrink-0">
                      <feature.icon className="w-6 h-6 text-music-primary" />
                    </div>
                    <div>
                      <span className="text-xs font-medium text-music-secondary uppercase tracking-wide">
                        {feature.category}
                      </span>
                      <h3 className="text-lg font-semibold mt-1 mb-2">{feature.title}</h3>
                      <p className="text-muted-foreground text-sm">{feature.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section className="container mx-auto px-4 text-center">
          <Card className="max-w-xl mx-auto border-0 bg-gradient-to-br from-music-primary/10 to-music-secondary/10">
            <CardContent className="p-12">
              <h2 className="text-2xl font-bold mb-4">Ready to Get Started?</h2>
              <p className="text-muted-foreground mb-6">
                Join teachers and students who are transforming their piano education with Zenshin Practice.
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

export default Features;
