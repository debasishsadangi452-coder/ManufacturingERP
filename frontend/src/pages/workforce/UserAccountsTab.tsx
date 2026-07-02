import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getUsers, updateUser, register as registerUser } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { KeyRound, Pencil, ShieldCheck, UserPlus, Users, Crown, Loader2 } from "lucide-react";

interface UserAccount {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  auto_approve_limit: number;
}

const ROLES = [
  { value: "production", label: "Production" },
  { value: "store", label: "Store" },
  { value: "quality", label: "Quality" },
  { value: "sales", label: "Sales" },
  { value: "finance", label: "Finance" },
  { value: "hr", label: "HR" },
];

const roleBadgeVariant = (role: string) => (role === "admin" ? "default" : "secondary");

export default function UserAccountsTab() {
  const { user } = useAuth();
  const { subscription, usage, refresh: refreshSubscription } = useSubscription();
  const qc = useQueryClient();
  const isAdmin = user?.role === "admin";

  const { data: accounts = [], isLoading } = useQuery<UserAccount[]>({
    queryKey: ["user-accounts"],
    queryFn: async () => (await getUsers()).data,
  });

  // Edit dialog state
  const [editing, setEditing] = useState<UserAccount | null>(null);
  const [editForm, setEditForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    role: "production",
    password: "",
  });

  // Add-member dialog state
  const [adding, setAdding] = useState(false);
  const [addForm, setAddForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    role: "production",
    password: "",
  });

  const userLimit = subscription?.user_limit ?? null;
  const atUserLimit = userLimit !== null && accounts.length >= userLimit;
  const companySlug = user?.company_slug ?? "company";
  const addUsernamePreview = `${
    addForm.first_name.toLowerCase().replace(/[^a-z0-9]/g, "") || "name"
  }.${addForm.role}@${companySlug}`;

  const describeError = (error: any) => {
    const data = error.response?.data;
    if (!data) return "Please try again.";
    if (typeof data === "string") return data;
    return Object.entries(data)
      .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(" ") : msgs}`)
      .join(" — ");
  };

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      const payload: Record<string, unknown> = {
        first_name: editForm.first_name,
        last_name: editForm.last_name,
        email: editForm.email,
      };
      if (editing.role !== "admin") payload.role = editForm.role;
      if (editForm.password) payload.password = editForm.password;
      return updateUser(editing.id, payload);
    },
    onSuccess: () => {
      toast.success("User updated");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["user-accounts"] });
    },
    onError: (error: any) => toast.error("Update failed", { description: describeError(error) }),
  });

  const addMutation = useMutation({
    mutationFn: async () => registerUser(addForm),
    onSuccess: (res: any) => {
      toast.success(`${res.data.username} registered`, {
        description: "Share this username and password with them — they'll use it to sign in.",
        duration: 8000,
      });
      setAdding(false);
      setAddForm({ first_name: "", last_name: "", email: "", role: "production", password: "" });
      qc.invalidateQueries({ queryKey: ["user-accounts"] });
      refreshSubscription();
    },
    onError: (error: any) => toast.error("Could not register user", { description: describeError(error) }),
  });

  const openEdit = (account: UserAccount) => {
    setEditing(account);
    setEditForm({
      first_name: account.first_name,
      last_name: account.last_name,
      email: account.email,
      role: account.role,
      password: "",
    });
  };

  return (
    <Card variant="glass" className="overflow-hidden border-none shadow-none">
      <CardHeader className="p-8 pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">
                User Accounts
              </CardTitle>
              <CardDescription className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Login accounts registered by the admin — only the admin can edit them
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={atUserLimit ? "destructive" : "outline"}>
              <Users className="mr-1 h-3 w-3" />
              {accounts.length}
              {userLimit !== null ? ` / ${userLimit}` : ""} users
            </Badge>
            {isAdmin && (
              <Button
                size="sm"
                onClick={() => setAdding(true)}
                disabled={atUserLimit}
                className="h-9 rounded-lg text-[10px] font-bold uppercase tracking-widest"
              >
                <UserPlus className="mr-2 h-3.5 w-3.5" />
                {atUserLimit ? "User limit reached" : "Add user"}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-8 pt-2">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          </div>
        ) : accounts.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-400">No user accounts yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-blue-50 dark:border-blue-900/20">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950/50 text-left">
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Username</th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Name</th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Email</th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Role</th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Auto-approve limit</th>
                  {isAdmin && <th className="px-4 py-3" />}
                </tr>
              </thead>
              <tbody>
                {accounts.map((account) => (
                  <tr
                    key={account.id}
                    className="border-t border-blue-50 dark:border-blue-900/10 hover:bg-blue-50/40 dark:hover:bg-blue-900/10 transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-slate-900 dark:text-white">{account.username}</td>
                    <td className="px-4 py-3 text-slate-900 dark:text-white">
                      {`${account.first_name} ${account.last_name}`.trim() || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{account.email || "—"}</td>
                    <td className="px-4 py-3">
                      <Badge variant={roleBadgeVariant(account.role)} className="capitalize">
                        {account.role === "admin" && <Crown className="mr-1 h-3 w-3" />}
                        {account.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-500">
                      {Number(account.auto_approve_limit).toLocaleString()}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 rounded-lg text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-blue-600"
                          onClick={() => openEdit(account)}
                        >
                          <Pencil className="mr-1.5 h-3 w-3" /> Edit
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      {/* Edit dialog (admin only) */}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit user</DialogTitle>
            <DialogDescription className="font-mono text-xs">{editing?.username}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">First name</Label>
                <Input
                  value={editForm.first_name}
                  onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Last name</Label>
                <Input
                  value={editForm.last_name}
                  onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Email</Label>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Role</Label>
              {editing?.role === "admin" ? (
                <div className="flex h-10 items-center rounded-md border border-input bg-muted/40 px-3 text-sm text-muted-foreground">
                  <Crown className="mr-2 h-3.5 w-3.5" /> Admin — role cannot be changed
                </div>
              ) : (
                <Select value={editForm.role} onValueChange={(role) => setEditForm({ ...editForm, role })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                <KeyRound className="h-3 w-3" /> New password (leave blank to keep current)
              </Label>
              <Input
                type="password"
                value={editForm.password}
                onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                placeholder="••••••••"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending}>
              {updateMutation.isPending ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</>
              ) : (
                "Save changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add user dialog (admin only) */}
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add user</DialogTitle>
            <DialogDescription>
              The username is auto-generated as name.role@{companySlug}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">First name *</Label>
                <Input
                  value={addForm.first_name}
                  onChange={(e) => setAddForm({ ...addForm, first_name: e.target.value })}
                  placeholder="First name"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Last name</Label>
                <Input
                  value={addForm.last_name}
                  onChange={(e) => setAddForm({ ...addForm, last_name: e.target.value })}
                  placeholder="Last name"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Email</Label>
              <Input
                type="email"
                value={addForm.email}
                onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                placeholder="user@company.com"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Password *</Label>
                <Input
                  type="password"
                  value={addForm.password}
                  onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                  placeholder="••••••••"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Role *</Label>
                <Select value={addForm.role} onValueChange={(role) => setAddForm({ ...addForm, role })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                    ))}
                    <SelectItem value="admin" disabled>Admin — already taken</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="rounded border border-border bg-muted/40 px-3 py-2">
              <p className="text-xs text-muted-foreground">
                Username: <span className="font-mono font-medium text-foreground">{addUsernamePreview}</span>
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdding(false)}>Cancel</Button>
            <Button
              onClick={() => addMutation.mutate()}
              disabled={addMutation.isPending || !addForm.first_name || !addForm.password}
            >
              {addMutation.isPending ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Registering...</>
              ) : (
                "Register user"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
