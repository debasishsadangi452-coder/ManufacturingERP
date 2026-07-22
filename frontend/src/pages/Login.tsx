import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { login as loginApi, BASE_URL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Lock, User, Loader2, Droplets, Eye, EyeOff, Wifi } from "lucide-react";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [serverStatus, setServerStatus] = useState<"warming" | "ready" | null>("warming");
  const { login, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    const warmUp = async () => {
      try {
        await fetch(`${BASE_URL}/api/health/`);
        if (!cancelled) {
          setServerStatus("ready");
          setTimeout(() => { if (!cancelled) setServerStatus(null); }, 2000);
        }
      } catch {
        // Can't reach server — don't block the form
        if (!cancelled) setServerStatus(null);
      }
    };
    warmUp();
    return () => { cancelled = true; };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await loginApi({ username, password });
      const { access, refresh } = response.data;
      await login(access, refresh);
      toast.success("Signed in successfully");
      navigate("/");
    } catch (error: any) {
      toast.error("Sign-in failed", {
        description: error.response?.data?.detail || "Invalid credentials. Please try again."
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Panel — Brand */}
      <div className="hidden lg:flex w-[420px] shrink-0 flex-col justify-between bg-[hsl(172,100%,18%)] p-10">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded bg-white/20">
            <Droplets className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white leading-none">VGT ERP AI</p>
            <p className="text-[10px] text-white/60 leading-none mt-0.5">AI-Powered ERP</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <div className="h-1 w-8 rounded-full bg-white/30" />
            <h2 className="text-3xl font-semibold text-white leading-snug">
              Enterprise Resource<br />Planning
            </h2>
            <p className="text-sm text-white/60 leading-relaxed">
              Integrated operations management for production, inventory, quality, logistics, and finance — purpose-built for refreshment beverage manufacturing.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Production", desc: "Batch scheduling & line monitoring" },
              { label: "Inventory", desc: "Real-time stock & warehouse tracking" },
              { label: "Quality", desc: "QC workflows & compliance records" },
              { label: "Finance", desc: "Costing, P&L, and procurement spend" },
            ].map((m) => (
              <div key={m.label} className="rounded bg-white/10 p-3">
                <p className="text-xs font-semibold text-white">{m.label}</p>
                <p className="text-[10px] text-white/50 mt-0.5 leading-snug">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[10px] text-white/30">
          &copy; {new Date().getFullYear()} VGT ERP AI. All rights reserved.
        </p>
      </div>

      {/* Right Panel — Login Form */}
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-2.5 mb-8">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-primary">
              <Droplets className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">VGT ERP AI</p>
              <p className="text-[10px] text-muted-foreground">AI-Powered ERP</p>
            </div>
          </div>

          <div className="mb-8">
            <h1 className="text-xl font-semibold text-foreground">Sign in to your account</h1>
            <p className="text-sm text-muted-foreground mt-1">Authorized personnel only.</p>
            {serverStatus === "warming" && (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 px-3 py-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600 dark:text-amber-400 shrink-0" />
                <p className="text-xs text-amber-700 dark:text-amber-300">Server is starting up — fill in your credentials, it'll be ready shortly.</p>
              </div>
            )}
            {serverStatus === "ready" && (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-green-200 bg-green-50 dark:bg-green-950/30 dark:border-green-800 px-3 py-2">
                <Wifi className="h-3.5 w-3.5 text-green-600 dark:text-green-400 shrink-0" />
                <p className="text-xs text-green-700 dark:text-green-300">Server ready</p>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-xs font-medium text-foreground">Email or username</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="username"
                  placeholder="you@company.com or name.role@company"
                  className="pl-9 h-10 text-sm"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-medium text-foreground">Password</Label>
                <button type="button" className="text-xs text-primary hover:underline">Forgot password?</button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="pl-9 pr-10 h-10 text-sm"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading || serverStatus === "warming"}
              className="w-full h-10 bg-primary hover:bg-primary/90 text-white font-medium"
            >
              {isLoading ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" />Signing in...</>
              ) : serverStatus === "warming" ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" />Starting server...</>
              ) : (
                "Sign In"
              )}
            </Button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or preview the app</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full h-10 border-primary/20 text-primary hover:bg-primary/5 font-medium"
              onClick={loginAsDemo}
            >
              Demo Access
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground mt-6">
            New to VGT ERP AI?{" "}
            <Link to="/register-company" className="text-primary hover:underline font-medium">
              Register your company
            </Link>
          </p>


          <p className="text-center text-[11px] text-muted-foreground mt-8">
            By signing in, you agree to VGT ERP AI's{" "}
            <a href="#" className="text-primary hover:underline">Terms of Use</a>{" "}
            and{" "}
            <a href="#" className="text-primary hover:underline">Privacy Policy</a>.
          </p>
        </div>
      </div>
    </div>
  );
}
