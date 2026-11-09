import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle, Ban, Building2, CheckCircle2, Copy, History, Loader2, LogOut, Plus, RefreshCw, Search, ShieldCheck, Trash2, Users,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import api from "@/lib/api";
import { apiError } from "@/lib/trackB";

const BASE = "/api/auth/superadmin/users";
const LOGINS = "/api/auth/superadmin/logins/";
const COMPANIES = "/api/auth/superadmin/companies/";
const DEFAULT_PASSWORD = "SmartiesDemo@2026";
const fmtDate = (d: any) => (d ? new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "Never");

type Tab = "users" | "logins" | "companies";
const selectCls = "h-9 rounded-md border border-border bg-background px-2 text-sm";

function StatusChip({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return ok
    ? <span className="rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-[11px] text-emerald-800">{children}</span>
    : <span className="rounded border border-red-300 bg-red-50 px-1.5 py-0.5 text-[11px] text-red-800">{children}</span>;
}

export default function SuperAdmin() {
  const { user, logout } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("users");
  const [q, setQ] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [state, setState] = useState("");
  const [loginQ, setLoginQ] = useState("");
  const [loginResult, setLoginResult] = useState("");

  // Create-company dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState(DEFAULT_PASSWORD);
  const [created, setCreated] = useState<any | null>(null);

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["superadmin-users", q, company, role, state],
    queryFn: async () => (await api.get(`${BASE}/`, { params: { q: q || undefined, company: company || undefined, role: role || undefined, status: state || undefined } })).data,
  });
  const logins = useQuery({
    queryKey: ["superadmin-logins", loginQ, loginResult],
    queryFn: async () => (await api.get(LOGINS, { params: { q: loginQ || undefined, result: loginResult || undefined } })).data,
    enabled: tab === "logins",
  });
  const companies = useQuery({
    queryKey: ["superadmin-companies"],
    queryFn: async () => (await api.get(COMPANIES)).data,
    // Keep checking while a demo company is still being built.
    refetchInterval: (query: any) => (query.state.data?.companies?.some((c: any) => c.demo_status === "creating") ? 4000 : false),
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["superadmin-users"] });

  // When a company finishes building, its users should appear in the other tabs.
  const creatingCount = (companies.data?.companies || []).filter((c: any) => c.demo_status === "creating").length;
  const prevCreating = useRef(creatingCount);
  useEffect(() => {
    if (prevCreating.current > 0 && creatingCount === 0) {
      refresh();
      qc.invalidateQueries({ queryKey: ["superadmin-logins"] });
      toast.success("Company is ready");
    }
    prevCreating.current = creatingCount;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creatingCount]);

  const block = useMutation({
    mutationFn: ({ id, on }: { id: number; on: boolean }) => api.post(`${BASE}/${id}/${on ? "block" : "unblock"}/`),
    onSuccess: (_r, { on }) => { refresh(); toast.success(on ? "User blocked — signed out and cannot log in" : "User unblocked"); },
    onError: (e) => toast.error("Not changed", { description: apiError(e) }),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`${BASE}/${id}/`),
    onSuccess: () => { refresh(); toast.success("User deleted"); },
    onError: (e) => toast.error("Could not delete", { description: apiError(e) }),
  });
  const createCompany = useMutation({
    mutationFn: () => api.post(COMPANIES, { name: newName, password: newPassword }),
    onSuccess: (res) => {
      setCreated(res.data);
      qc.invalidateQueries({ queryKey: ["superadmin-companies"] });
      setTab("companies");
    },
    onError: (e) => toast.error("Company not created", { description: apiError(e) }),
  });

  const closeCreate = () => {
    setCreateOpen(false);
    setCreated(null);
    setNewName("");
    setNewPassword(DEFAULT_PASSWORD);
  };
  const copyCredentials = async () => {
    const c = created?.credentials;
    if (!c) return;
    const text = `Company: ${created.name}\n${c.logins.map((l: string) => `Login: ${l}`).join("\n")}\nPassword: ${c.password}`;
    try { await navigator.clipboard.writeText(text); toast.success("Copied"); } catch { toast.error("Could not copy — select the text instead"); }
  };

  const users: any[] = data?.users || [];
  const summary = data?.summary;
  const roles = Array.from(new Set(users.map((u) => u.role))).sort();
  const events: any[] = logins.data?.events || [];
  const companyRows: any[] = companies.data?.companies || [];

  const tabBtn = (id: Tab, label: string, Icon: any) => (
    <button
      key={id}
      onClick={() => setTab(id)}
      className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium ${tab === id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
    >
      <Icon className="h-4 w-4" />{label}
    </button>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-8">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <div>
            <h1 className="text-base font-semibold leading-tight">Platform administration</h1>
            <p className="text-xs text-muted-foreground">Signed in as {user?.email || user?.username}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="mr-1 h-4 w-4" />Create company</Button>
          <Button variant="outline" size="sm" onClick={() => { logout(); window.location.href = "/login"; }}><LogOut className="mr-1 h-4 w-4" />Sign out</Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-8">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {[["Users", summary?.users, Users], ["Active", summary?.active, CheckCircle2], ["Blocked", summary?.blocked, Ban], ["Companies", summary?.companies, ShieldCheck]].map(([label, value, Icon]: any) => (
            <div key={label} className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">{label}<Icon className="h-4 w-4" /></div>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{value ?? "—"}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-1 border-b border-border">
          {tabBtn("users", "Users", Users)}
          {tabBtn("logins", "Login activity", History)}
          {tabBtn("companies", "Companies", Building2)}
        </div>

        {tab === "users" && (
          <>
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-2">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, username, company…" className="h-9 pl-8" aria-label="Search users" />
              </div>
              <select className={selectCls} value={company} onChange={(e) => setCompany(e.target.value)} aria-label="Company">
                <option value="">All companies</option>
                {(data?.companies || []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select className={`${selectCls} capitalize`} value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role">
                <option value="">All roles</option>
                {roles.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <select className={selectCls} value={state} onChange={(e) => setState(e.target.value)} aria-label="Status">
                <option value="">Active and blocked</option><option value="active">Active</option><option value="blocked">Blocked</option>
              </select>
              <Button variant="outline" size="sm" className="h-9" onClick={() => refetch()} disabled={isFetching} aria-label="Refresh"><RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /></Button>
            </div>

            {isLoading ? <div className="h-40 animate-pulse rounded-lg border border-border bg-muted/40" />
              : isError ? <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">Couldn't load users. <Button variant="link" className="h-auto p-0" onClick={() => refetch()}>Try again</Button></div>
              : (
                <div className="overflow-x-auto rounded-lg border border-border bg-card">
                  <table className="w-full text-sm">
                    <thead className="border-b border-border text-left text-xs text-muted-foreground">
                      <tr><th className="p-2 font-medium">User</th><th className="p-2 font-medium">Company</th><th className="p-2 font-medium">Role</th><th className="p-2 font-medium">Last login</th><th className="p-2 font-medium">Last IP</th><th className="p-2 font-medium">Status</th><th className="p-2" /></tr>
                    </thead>
                    <tbody>
                      {users.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No users match.</td></tr>}
                      {users.map((u) => {
                        const busy = (block.isPending && block.variables?.id === u.id) || (remove.isPending && remove.variables === u.id);
                        return (
                          <tr key={u.id} className="border-t border-border">
                            <td className="p-2"><div className="font-medium">{u.name || u.username}</div><div className="text-xs text-muted-foreground">{u.email || u.username}</div></td>
                            <td className="p-2">{u.company_name || <span className="text-muted-foreground">—</span>}</td>
                            <td className="p-2 capitalize">{u.role}</td>
                            <td className="p-2 text-xs text-muted-foreground">{fmtDate(u.last_login)}</td>
                            <td className="p-2 font-mono text-xs">{u.last_login_ip || <span className="text-muted-foreground">—</span>}</td>
                            <td className="p-2"><StatusChip ok={u.is_active}>{u.is_active ? "Active" : "Blocked"}</StatusChip></td>
                            <td className="p-2">
                              {u.is_protected ? <span className="text-xs text-muted-foreground">Super admin</span> : (
                                <div className="flex justify-end gap-1">
                                  <Button size="sm" variant="outline" className="h-8" disabled={busy} onClick={() => block.mutate({ id: u.id, on: u.is_active })}>
                                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : u.is_active ? <><Ban className="mr-1 h-3.5 w-3.5" />Block</> : <><CheckCircle2 className="mr-1 h-3.5 w-3.5" />Unblock</>}
                                  </Button>
                                  <Button size="sm" variant="ghost" className="h-8 text-destructive" disabled={busy} aria-label={`Delete ${u.username}`}
                                    onClick={() => { if (window.confirm(`Permanently delete ${u.name || u.username}? This cannot be undone. Use Block to suspend them temporarily.`)) remove.mutate(u.id); }}>
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
          </>
        )}

        {tab === "logins" && (
          <>
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-2">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={loginQ} onChange={(e) => setLoginQ(e.target.value)} placeholder="Search username, IP address, company…" className="h-9 pl-8" aria-label="Search login activity" />
              </div>
              <select className={selectCls} value={loginResult} onChange={(e) => setLoginResult(e.target.value)} aria-label="Result">
                <option value="">Successful and failed</option><option value="success">Successful</option><option value="failed">Failed</option>
              </select>
              <Button variant="outline" size="sm" className="h-9" onClick={() => logins.refetch()} disabled={logins.isFetching} aria-label="Refresh"><RefreshCw className={`h-4 w-4 ${logins.isFetching ? "animate-spin" : ""}`} /></Button>
            </div>
            {logins.isLoading ? <div className="h-40 animate-pulse rounded-lg border border-border bg-muted/40" />
              : logins.isError ? <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">Couldn't load login activity. <Button variant="link" className="h-auto p-0" onClick={() => logins.refetch()}>Try again</Button></div>
              : (
                <div className="overflow-x-auto rounded-lg border border-border bg-card">
                  <table className="w-full text-sm">
                    <thead className="border-b border-border text-left text-xs text-muted-foreground">
                      <tr><th className="p-2 font-medium">When</th><th className="p-2 font-medium">User</th><th className="p-2 font-medium">Company</th><th className="p-2 font-medium">Result</th><th className="p-2 font-medium">IP address</th><th className="p-2 font-medium">Browser</th></tr>
                    </thead>
                    <tbody>
                      {events.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No sign-ins recorded yet. New sign-ins appear here with their IP address.</td></tr>}
                      {events.map((e) => (
                        <tr key={e.id} className="border-t border-border">
                          <td className="whitespace-nowrap p-2 text-xs text-muted-foreground">{fmtDate(e.created_at)}</td>
                          <td className="p-2"><div className="font-medium">{e.name || e.username}</div><div className="text-xs text-muted-foreground">{e.username}</div></td>
                          <td className="p-2">{e.company_name || <span className="text-muted-foreground">—</span>}</td>
                          <td className="p-2"><StatusChip ok={e.success}>{e.success ? "Signed in" : "Failed"}</StatusChip></td>
                          <td className="p-2 font-mono text-xs" title={e.forwarded_for ? `Forwarded for: ${e.forwarded_for}` : undefined}>{e.ip_address || "—"}</td>
                          <td className="max-w-[240px] truncate p-2 text-xs text-muted-foreground" title={e.user_agent}>{e.user_agent || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            <p className="text-xs text-muted-foreground">Shows the 200 most recent attempts. Hover an IP address to see the full forwarding chain.</p>
          </>
        )}

        {tab === "companies" && (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground">
                <tr><th className="p-2 font-medium">Company</th><th className="p-2 font-medium">Admin login</th><th className="p-2 font-medium">Users</th><th className="p-2 font-medium">Created</th><th className="p-2 font-medium">Status</th></tr>
              </thead>
              <tbody>
                {companies.isLoading && <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">Loading…</td></tr>}
                {!companies.isLoading && companyRows.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No companies yet. Use “Create company”.</td></tr>}
                {companyRows.map((c) => (
                  <tr key={c.id} className="border-t border-border align-top">
                    <td className="p-2"><div className="font-medium">{c.name}</div><div className="text-xs text-muted-foreground">{c.slug}</div></td>
                    <td className="p-2 font-mono text-xs">{c.demo_status === "failed" ? "—" : `admin@${c.slug}`}</td>
                    <td className="p-2 tabular-nums">{c.users}</td>
                    <td className="p-2 text-xs text-muted-foreground">{fmtDate(c.created_at)}</td>
                    <td className="p-2">
                      {c.demo_status === "creating" && <span className="flex items-center gap-1 text-xs text-amber-700"><Loader2 className="h-3.5 w-3.5 animate-spin" />Creating demo data…</span>}
                      {c.demo_status === "failed" && (
                        <div className="max-w-xs text-xs text-red-800"><span className="flex items-center gap-1 font-medium"><AlertTriangle className="h-3.5 w-3.5" />Failed</span><span className="text-muted-foreground">{c.demo_error} Use “Create company” with the same name to retry.</span></div>
                      )}
                      {c.demo_status !== "creating" && c.demo_status !== "failed" && <StatusChip ok>Ready</StatusChip>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      <Dialog open={createOpen} onOpenChange={(open) => { if (!open) closeCreate(); }}>
        <DialogContent className="sm:max-w-md">
          {!created ? (
            <form onSubmit={(e) => { e.preventDefault(); createCompany.mutate(); }} className="space-y-4">
              <DialogHeader>
                <DialogTitle>Create company</DialogTitle>
                <DialogDescription>
                  Makes a new company with the same demo data as Smarties Foods (items, BOMs, vendors, customer, orders, production, invoice) and its own logins. It takes a minute or two.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-1.5">
                <label htmlFor="new-company-name" className="text-sm font-medium">Company name</label>
                <Input id="new-company-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Sweet Crumbs Bakery" maxLength={100} autoFocus required />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="new-company-password" className="text-sm font-medium">Password for the demo logins</label>
                <Input id="new-company-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={8} required />
                <p className="text-xs text-muted-foreground">Used for the admin, production, quality and store users. At least 8 characters.</p>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeCreate}>Cancel</Button>
                <Button type="submit" disabled={createCompany.isPending || newName.trim().length < 2 || newPassword.length < 8}>
                  {createCompany.isPending ? <><Loader2 className="mr-1 h-4 w-4 animate-spin" />Creating…</> : "Create company"}
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle>{created.name} is being created</DialogTitle>
                <DialogDescription>The demo data is being built now. You can use these logins once its status shows Ready. Save the password: it is not shown again.</DialogDescription>
              </DialogHeader>
              <div className="space-y-1 rounded-md border border-border bg-muted/40 p-3 font-mono text-xs">
                {created.credentials.logins.map((l: string) => <div key={l}>{l}</div>)}
                <div className="pt-1">Password: {created.credentials.password}</div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={copyCredentials}><Copy className="mr-1 h-4 w-4" />Copy</Button>
                <Button type="button" onClick={closeCreate}>Done</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
