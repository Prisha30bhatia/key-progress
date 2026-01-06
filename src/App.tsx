import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { Auth } from "./pages/Auth";
import { RoleSelection } from "./pages/RoleSelection";
import { JoinClass } from "./pages/JoinClass";
import { TeacherDashboard } from "./pages/TeacherDashboard";
import { StudentDashboard } from "./pages/StudentDashboard";
import { CreateClass } from "./pages/CreateClass";
import { ViewStudents } from "./pages/ViewStudents";
import { StudentProfile } from "./pages/StudentProfile";
import { ClassView } from "./pages/ClassView";
import { AssignmentViewer } from "./pages/AssignmentViewer";
import { Messages } from "./pages/Messages";
import Pricing from "./pages/Pricing";
import ForTeachers from "./pages/ForTeachers";
import ForStudents from "./pages/ForStudents";
import Features from "./pages/Features";
import Contact from "./pages/Contact";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/role-selection" element={<RoleSelection />} />
          <Route path="/join-class" element={<JoinClass />} />
          <Route path="/teacher-dashboard" element={<TeacherDashboard />} />
          <Route path="/student-dashboard" element={<StudentDashboard />} />
          <Route path="/create-class" element={<CreateClass />} />
          <Route path="/view-students/:classId" element={<ViewStudents />} />
          <Route path="/student-profile/:classId/:studentId" element={<StudentProfile />} />
          <Route path="/class/:classId" element={<ClassView />} />
          <Route path="/assignment/:assignmentId" element={<AssignmentViewer />} />
          <Route path="/messages/:classId/:userId" element={<Messages />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/for-teachers" element={<ForTeachers />} />
          <Route path="/for-students" element={<ForStudents />} />
          <Route path="/features" element={<Features />} />
          <Route path="/contact" element={<Contact />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
