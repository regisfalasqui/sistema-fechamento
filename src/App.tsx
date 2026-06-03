import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import PurchaseClosingPage from "./pages/PurchaseClosingPage";
import LoginPage from "./pages/LoginPage"; // Need to copy this too or simplify

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { session, loading, isAuthorized, signOut } = useAuth();
  
  if (loading) return <div className="h-screen w-screen flex items-center justify-center">Carregando...</div>;
  
  if (!session) return <Navigate to="/login" replace />;
  
  if (!isAuthorized) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center space-y-4">
        <h1 className="text-xl font-bold text-destructive">Acesso Não Autorizado</h1>
        <p className="text-muted-foreground">Sua conta ainda não foi autorizada por um administrador.</p>
        <button onClick={() => signOut()} className="px-4 py-2 bg-primary text-white rounded">Sair</button>
      </div>
    );
  }
  
  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<ProtectedRoute><PurchaseClosingPage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
