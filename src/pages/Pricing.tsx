import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Pricing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 flex items-center justify-center px-4 pt-24 pb-16">
        <Card className="max-w-lg w-full text-center border-0 bg-card/60 backdrop-blur-sm">
          <CardContent className="p-12">
            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-gradient-to-br from-music-primary to-music-secondary flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold mb-4">Pricing Coming Soon</h1>
            <p className="text-muted-foreground text-lg mb-8">
              Pricing is not finalized yet. For now, <span className="text-music-primary font-semibold">Zenshin Practice is completely free</span> to use!
            </p>
            <Button variant="hero" size="lg" onClick={() => navigate('/auth?mode=signup')}>
              Get Started Free
            </Button>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default Pricing;
