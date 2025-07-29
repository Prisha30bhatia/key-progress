import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, Piano, BarChart3, Users, Clock, Award } from "lucide-react";

const features = [
  {
    icon: Upload,
    title: "Sheet Music Upload",
    description: "Easily upload and manage sheet music for your students. Support for PDF, MIDI, and image formats.",
    gradient: "from-music-accent to-music-warm"
  },
  {
    icon: Piano,
    title: "Interactive Piano",
    description: "Virtual piano interface with real-time feedback and accuracy tracking for student practice sessions.",
    gradient: "from-music-primary to-music-secondary"
  },
  {
    icon: BarChart3,
    title: "Progress Tracking",
    description: "Comprehensive analytics and progress reports to monitor student improvement over time.",
    gradient: "from-music-cool to-music-primary"
  },
  {
    icon: Users,
    title: "Student Management",
    description: "Organize your students, assign lessons, and track their individual learning journeys.",
    gradient: "from-music-secondary to-music-accent"
  },
  {
    icon: Clock,
    title: "Practice Logs",
    description: "Students can log practice time and teachers can review session recordings and feedback.",
    gradient: "from-music-warm to-music-cool"
  },
  {
    icon: Award,
    title: "Achievement System",
    description: "Motivate students with badges, certificates, and milestone celebrations.",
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
              Teach Piano Online
            </span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Our comprehensive platform provides all the tools teachers and students need for effective online piano education.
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