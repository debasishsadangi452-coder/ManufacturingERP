import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { login as loginApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { Lock, User, Loader2, Factory, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await loginApi({ username, password });
      const { access, refresh } = response.data;
      await login(access, refresh);
      toast.success("Login Successful", { description: "Welcome to FreshFizz ERP" });
      navigate("/");
    } catch (error: any) {
      toast.error("Login Failed", { 
        description: error.response?.data?.detail || "Invalid credentials. Please try again." 
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden font-sans">
      {/* Cinematic Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-primary/10 rounded-full blur-[150px] animate-float" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-blue-500/10 rounded-full blur-[150px] animate-float" style={{ animationDelay: '3s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(255,215,0,0.05)_0,transparent_70%)]" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
        className="w-full max-w-[480px] relative z-10"
      >
        {/* Brand Header */}
        <div className="flex flex-col items-center gap-4 mb-10">
          <motion.div 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="p-4 rounded-[2rem] bg-gradient-gold shadow-2xl shadow-primary/20 relative group"
          >
            <div className="absolute inset-0 rounded-[2rem] bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <Factory className="h-10 w-10 text-primary-foreground relative z-10" />
          </motion.div>
          <div className="text-center space-y-1">
            <h1 className="text-4xl font-black tracking-tight font-outfit text-foreground glow-text">
              FreshFizz
            </h1>
            <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-primary/70">
              Industrial Management Suite
            </p>
          </div>
        </div>

        <div className="premium-card p-1 rounded-[2.5rem]">
          <div className="bg-card/40 backdrop-blur-3xl rounded-[2.3rem] p-8 md:p-10 border border-white/5">
            <div className="space-y-2 mb-8">
              <h2 className="text-2xl font-bold font-outfit text-foreground">Welcome Back</h2>
              <p className="text-sm text-muted-foreground">Authorized personnel only. Please sign in.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2.5">
                <Label htmlFor="username" className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 ml-1">Username</Label>
                <div className="relative group">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input
                    id="username"
                    placeholder="Enter your username"
                    className="h-14 pl-12 bg-white/5 border-white/5 focus:border-primary/30 rounded-2xl transition-all duration-300 placeholder:text-muted-foreground/30"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between ml-1">
                  <Label htmlFor="password" className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Password</Label>
                  <button type="button" className="text-[10px] font-bold uppercase tracking-widest text-primary/60 hover:text-primary transition-colors">Forgot?</button>
                </div>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    className="h-14 pl-12 bg-white/5 border-white/5 focus:border-primary/30 rounded-2xl transition-all duration-300 placeholder:text-muted-foreground/30"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={isLoading}
                className={cn(
                  "btn-premium w-full h-14 text-sm font-bold uppercase tracking-[0.2em] flex items-center justify-center gap-2 mb-4",
                  isLoading && "opacity-80 cursor-not-allowed"
                )}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    Initialize Session
                    <ChevronRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <button 
                type="button"
                onClick={async () => {
                  setIsLoading(true);
                  // Simulate network delay
                  await new Promise(resolve => setTimeout(resolve, 1000));
                  await login('demo-token', 'demo-refresh');
                  toast.success("Demo Mode Active", { description: "Logged in as Demo Administrator" });
                  navigate("/");
                  setIsLoading(false);
                }}
                className="w-full h-12 text-[10px] font-bold uppercase tracking-[0.3em] text-primary/40 hover:text-primary transition-all duration-300 border border-primary/10 hover:border-primary/30 rounded-2xl flex items-center justify-center gap-2"
              >
                Enter as Demo Guest
              </button>
            </form>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center gap-6">
          <div className="flex items-center gap-8 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/40">
            <span className="hover:text-primary cursor-pointer transition-colors">Privacy</span>
            <span className="hover:text-primary cursor-pointer transition-colors">Security</span>
            <span className="hover:text-primary cursor-pointer transition-colors">Compliance</span>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/20">
            &copy; {new Date().getFullYear()} FreshFizz Beverages Industrial. All rights reserved.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
