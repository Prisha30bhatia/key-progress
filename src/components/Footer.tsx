import { Music, Mail, MapPin, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";

export const Footer = () => {
  return (
    <footer className="bg-music-primary text-white py-16">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Music className="h-8 w-8" />
              <h3 className="text-2xl font-bold">Zenshin Practice</h3>
            </div>
            <p className="text-white/80 leading-relaxed">
              Transforming piano education through innovative technology and personalized learning experiences.
            </p>
          </div>
          
          <div>
            <h4 className="text-lg font-semibold mb-4">Platform</h4>
            <ul className="space-y-2 text-white/80">
              <li><a href="/for-teachers" className="hover:text-white transition-colors">For Teachers</a></li>
              <li><a href="/for-students" className="hover:text-white transition-colors">For Students</a></li>
              <li><a href="/features" className="hover:text-white transition-colors">Features</a></li>
              <li><a href="/pricing" className="hover:text-white transition-colors">Pricing</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-lg font-semibold mb-4">Support</h4>
            <ul className="space-y-2 text-white/80">
              <li><a href="#" className="hover:text-white transition-colors">Help Center</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Contact Us</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-lg font-semibold mb-4">Contact</h4>
            <div className="space-y-3 text-white/80">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5" />
                <span>zanshinpractice@gmail.com</span>
              </div>
              <Link to="/contact" className="flex items-center gap-3 hover:text-white transition-colors">
                <MessageSquare className="h-5 w-5" />
                <span>Contact Us</span>
              </Link>
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5" />
                <span>Dallas, Texas</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="border-t border-white/20 mt-12 pt-8 text-center text-white/60">
          <p>&copy; 2024 Zenshin Practice. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};