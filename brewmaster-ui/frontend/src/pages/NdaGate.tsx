import { useState } from "react";
import { FileLock2, LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

const CLAUSES: [string, string][] = [
  ["Confidential Information", "All non-public information you see in this system — customers, prices, quotations, recipes and bills of materials, production methods and costs, suppliers, financial records, employee data and reports — is confidential."],
  ["Your obligations", "You will use Confidential Information only to do your work for your company, keep it secure, and not copy, export, photograph, share or discuss it with anyone who is not authorised to see it."],
  ["Credentials", "Your login is personal. You will not share your password or let anyone else use your session, and you will report any suspected misuse straight away."],
  ["Exclusions", "These duties do not apply to information that is public through no fault of yours, or that you are legally required to disclose (tell your company first where the law allows)."],
  ["Duration", "Your duty of confidentiality continues after you stop using the system or leave the company."],
  ["Consequences", "Breach may lead to disciplinary action, termination of access, and legal remedies, including damages and injunctive relief."],
];

/** Shown after every login; the app stays closed until the NDA is accepted. */
export default function NdaGate() {
  const { user, acceptNda, logout } = useAuth();
  const [agreed, setAgreed] = useState(false);
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.username;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-2xl rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="mb-4 flex items-center gap-3">
          <FileLock2 className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-lg font-semibold leading-tight">Non-Disclosure Agreement</h1>
            <p className="text-xs text-muted-foreground">Please read and accept to continue{user?.company_name ? ` · ${user.company_name}` : ""}</p>
          </div>
        </div>

        <div className="max-h-[50vh] space-y-3 overflow-y-auto rounded-md border border-border bg-muted/30 p-4 text-sm" tabIndex={0} aria-label="Agreement text">
          <p>
            This agreement is between <b>{user?.company_name || "your company"}</b> ("the Company") and <b>{name}</b> ("you"),
            and applies each time you sign in to this system.
          </p>
          {CLAUSES.map(([title, text], i) => (
            <p key={title}><b>{i + 1}. {title}.</b> {text}</p>
          ))}
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-2 text-sm">
          <Checkbox checked={agreed} onCheckedChange={(v) => setAgreed(!!v)} className="mt-0.5" aria-label="I have read and agree to the NDA" />
          <span>I have read this Non-Disclosure Agreement and agree to be bound by it.</span>
        </label>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={() => { logout(); window.location.href = "/login"; }}><LogOut className="mr-1 h-4 w-4" />Decline and sign out</Button>
          <Button disabled={!agreed} onClick={acceptNda}>Accept and continue</Button>
        </div>
      </div>
    </div>
  );
}
