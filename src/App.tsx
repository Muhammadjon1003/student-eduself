import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Marketplace from "./pages/Marketplace.tsx";
import Wallet from "./pages/Wallet.tsx";
import Pro from "./pages/Pro.tsx";
import Index from "./pages/Index.tsx";
import Auth from "./pages/Auth.tsx";
import Profile from "./pages/Profile.tsx";
import Games from "./pages/Games.tsx";
import TestPage from "./pages/TestPage.tsx";
import Universities from "./pages/Universities.tsx";
import Leaderboard from "./pages/Leaderboard.tsx";
import Friends from "./pages/Friends.tsx";
import Battles from "./pages/Battles.tsx";
import CustomTopic from "./pages/CustomTopic.tsx";
import Notifications from "./pages/Notifications.tsx";
import TopicsRoadmap from "./pages/TopicsRoadmap.tsx";
import TextAnalyzer from "./pages/TextAnalyzer.tsx";
import Slides from "./pages/Slides.tsx";
import AiTutorGate from "./pages/AiTutorGate.tsx";
import MockExams from "./pages/MockExams.tsx";
import Practice from "./pages/Practice.tsx";
import MockDtm from "./pages/MockDtm.tsx";
import MockMilliy from "./pages/MockMilliy.tsx";
import MockCefr from "./pages/MockCefr.tsx";
import MockSat from "./pages/MockSat.tsx";
import MockIelts from "./pages/MockIelts.tsx";
import ApiDocs from "./pages/ApiDocs.tsx";
import NotFound from "./pages/NotFound.tsx";
import PwaInstallBanner from "./components/PwaInstallBanner.tsx";
import PageLoader from "./components/PageLoader.tsx";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { loading } = useAuth();
  if (loading) return <PageLoader />;
  return <>{children}</>;
};

const isApiSubdomain =
  typeof window !== "undefined" && window.location.hostname.startsWith("api.");

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <LanguageProvider>
      <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <PwaInstallBanner />
          <Routes>
            <Route path="/docs" element={<PublicRoute><ApiDocs /></PublicRoute>} />
            <Route path="/api/docs" element={<PublicRoute><ApiDocs /></PublicRoute>} />
            <Route path="/auth" element={<PublicRoute><Auth /></PublicRoute>} />
            <Route
              path="/"
              element={
                isApiSubdomain ? (
                  <PublicRoute><ApiDocs /></PublicRoute>
                ) : (
                  <ProtectedRoute><Index /></ProtectedRoute>
                )
              }
            />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/games" element={<ProtectedRoute><Games /></ProtectedRoute>} />
            <Route path="/test" element={<ProtectedRoute><TestPage /></ProtectedRoute>} />
            <Route path="/universities" element={<ProtectedRoute><Universities /></ProtectedRoute>} />
            <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
            <Route path="/friends" element={<ProtectedRoute><Friends /></ProtectedRoute>} />
            <Route path="/battles" element={<ProtectedRoute><Battles /></ProtectedRoute>} />
            <Route path="/custom-topic" element={<ProtectedRoute><CustomTopic /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
            <Route path="/subjects/:subjectId" element={<ProtectedRoute><TopicsRoadmap /></ProtectedRoute>} />
            <Route path="/text-analyzer" element={<ProtectedRoute><TextAnalyzer /></ProtectedRoute>} />
            <Route path="/slides" element={<ProtectedRoute><Slides /></ProtectedRoute>} />
            <Route path="/ai-tutor" element={<ProtectedRoute><AiTutorGate /></ProtectedRoute>} />
            <Route path="/practice" element={<ProtectedRoute><Practice /></ProtectedRoute>} />
            <Route path="/mock" element={<ProtectedRoute><MockExams /></ProtectedRoute>} />
            <Route path="/mock/dtm/:subject" element={<ProtectedRoute><MockDtm /></ProtectedRoute>} />
            <Route path="/mock/milliy/:subject" element={<ProtectedRoute><MockMilliy /></ProtectedRoute>} />
            <Route path="/mock/cefr/:level" element={<ProtectedRoute><MockCefr /></ProtectedRoute>} />
            <Route path="/mock/sat/:section" element={<ProtectedRoute><MockSat /></ProtectedRoute>} />
            <Route path="/mock/ielts/:module" element={<ProtectedRoute><MockIelts /></ProtectedRoute>} />
            <Route path="/marketplace" element={<ProtectedRoute><Marketplace /></ProtectedRoute>} />
            <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
            <Route path="/pro" element={<ProtectedRoute><Pro /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
      </ThemeProvider>
      </LanguageProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
