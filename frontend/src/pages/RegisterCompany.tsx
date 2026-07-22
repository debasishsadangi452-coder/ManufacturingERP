import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { registerCompany } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Droplets, Building2, User, Mail, Lock, Loader2, Eye, EyeOff, AtSign } from "lucide-react";

const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

export default function RegisterCompany() {
  const [companyName, setCompanyName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const usernamePreview = useMemo(() => {
    const name = slugify(firstName) || "yourname";
    const company = slugify(companyName) || "yourcompany";
    return `${name}.admin@${company}`;
  }, [firstName, companyName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await registerCompany({
        company_name: companyName,
        first_name: firstName,
        last_name: lastName,
        email,
        password,
      });
      const { access, refresh, username } = res.data;
      toast.success("Company registered!", {
        description: `Your admin username is ${username} — you can also sign in with your email.`,
        duration: 8000,
      });
      await login(access, refresh);
      navigate("/");
    } catch (error: any) {
      const data = error.response?.data;
      const description = data
        ? Object.entries(data)
            .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(" ") : msgs}`)
            .join(" — ")
        : "Please check the details and try again.";
      toast.error("Registration failed", { description });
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
              Register your<br />company
            </h2>
            <p className="text-sm text-white/60 leading-relaxed">
              Create your company workspace in minutes: pick a plan, add your team, and run your plant on VGT ERP AI.
            </p>
          </div>

          <div className="space-y-3">
            {[
              { step: "1", label: "Register your company", desc: "You become the admin — one admin per company" },
              { step: "2", label: "Select a subscription plan", desc: "Starter, Standard, Professional or Premium AI" },
              { step: "3", label: "Add your team members", desc: "Each gets a username like name.role@company" },
            ].map((s) => (
              <div key={s.step} className="flex items-start gap-3 rounded bg-white/10 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold text-white">
                  {s.step}
                </span>
                <div>
                  <p className="text-xs font-semibold text-white">{s.label}</p>
                  <p className="text-[10px] text-white/50 mt-0.5 leading-snug">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[10px] text-white/30">
          &copy; {new Date().getFullYear()} VGT ERP AI. All rights reserved.
        </p>
      </div>

      {/* Right Panel — Registration Form */}
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="flex lg:hidden items-center gap-2.5 mb-8">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-primary">
              <Droplets className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">VGT ERP AI</p>
              <p className="text-[10px] text-muted-foreground">AI-Powered ERP</p>
            </div>
          </div>

          <div className="mb-6">
            <h1 className="text-xl font-semibold text-foreground">Register your company</h1>
            <p className="text-sm text-muted-foreground mt-1">
              You'll be the company admin and always sign in with your email.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="companyName" className="text-xs font-medium text-foreground">Company name</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="companyName"
                  placeholder="Acme Beverages"
                  className="pl-9 h-10 text-sm"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="firstName" className="text-xs font-medium text-foreground">First name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="firstName"
                    placeholder="First name"
                    className="pl-9 h-10 text-sm"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName" className="text-xs font-medium text-foreground">Last name</Label>
                <Input
                  id="lastName"
                  placeholder="Last name"
                  className="h-10 text-sm"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-medium text-foreground">Email (you sign in with this)</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@company.com"
                  className="pl-9 h-10 text-sm"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-medium text-foreground">Password</Label>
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
                  minLength={6}
                  autoComplete="new-password"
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

            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2">
              <AtSign className="h-3.5 w-3.5 shrink-0 text-primary" />
              <p className="text-xs text-muted-foreground">
                Your admin username will be{" "}
                <span className="font-mono font-medium text-foreground">{usernamePreview}</span>
              </p>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-10 bg-primary hover:bg-primary/90 text-white font-medium"
            >
              {isLoading ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" />Creating company...</>
              ) : (
                "Register company"
              )}
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground mt-6">
            Already have an account?{" "}
            <Link to="/login" className="text-primary hover:underline font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
