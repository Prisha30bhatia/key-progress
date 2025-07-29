import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, Piano, BarChart3, Users, Clock, Award } from "lucide-react";

const features = [
  {
    icon: Upload,
    title: "Practice Recording Upload",
    description: "Students easily upload their practice session recordings from home. Support for audio and video formats.",
    gradient: "from-music-accent to-music-warm"
  },
  {
    icon: Piano,
    title: "Audio Analysis",
    description: "Advanced audio processing analyzes timing, pitch accuracy, and technique for detailed performance insights.",
    gradient: "from-music-primary to-music-secondary"
  },
  {
    icon: BarChart3,
    title: "Practice Progress Tracking",
    description: "Monitor student practice frequency, duration, and improvement over time with visual analytics.",
    gradient: "from-music-cool to-music-primary"
  },
  {
    icon: Users,
    title: "Teacher Dashboard",
    description: "Centralized dashboard for teachers to review all student submissions and provide comprehensive feedback.",
    gradient: "from-music-secondary to-music-accent"
  },
  {
    icon: Clock,
    title: "Practice Session Review",
    description: "Teachers can review recorded practice sessions and provide timestamped feedback and guidance.",
    gradient: "from-music-warm to-music-cool"
  },
  {
    icon: Award,
    title: "Performance Assessment",
    description: "Detailed scoring system tracks technical accuracy, musical expression, and overall progress.",
    gradient: "from-music-accent to-music-primary"
  }
];

export const Features = () => {
  return (
    <section id="features" className="py-20 bg-secondary/20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">
            Everything You Need to 
            <span className="block bg-gradient-to-r from-music-primary to-music-accent bg-clip-text text-transparent">
              Monitor Student Practice
            </span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Our comprehensive platform enables teachers to effectively monitor and assess student practice sessions from anywhere.
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <Card key={index} className="group hover:shadow-lg transition-all duration-300 border-0 bg-card/60 backdrop-blur-sm">
              <CardHeader className="text-center pb-4">
                <div className={`w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br ${feature.gradient} p-4 mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon className="w-full h-full text-white" />
                </div>
                <CardTitle className="text-xl">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center text-muted-foreground leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};