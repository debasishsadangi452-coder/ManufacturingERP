import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Factory } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";

const KEY = "active_factory";

/** Admin only: choose one factory and every page narrows to it; "All factories" removes the filter. */
export function FactorySelector() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const isAdmin = user?.role === "admin";
  const sites = useQuery({
    queryKey: ["factory-selector"],
    queryFn: async () => (await api.get("/api/solinst/sites/", { headers: { "X-Factory": "" } })).data as { id: number; code: string; name: string }[],
    enabled: isAdmin,
    retry: false,
  });
  if (!isAdmin || !sites.data || sites.data.length === 0) return null;

  const chosen = localStorage.getItem(KEY) ?? "";
  // A factory that was closed or deleted since the last visit would otherwise filter everything to nothing.
  const valid = sites.data.some((s) => String(s.id) === chosen) ? chosen : "";
  if (chosen && !valid) localStorage.removeItem(KEY);

  const change = (value: string) => {
    if (value) localStorage.setItem(KEY, value);
    else localStorage.removeItem(KEY);
    qc.invalidateQueries();
    window.dispatchEvent(new Event("factory-changed"));
  };
  const name = sites.data.find((s) => String(s.id) === valid);

  return (
    <div className="flex flex-wrap items-center gap-3 border-b bg-muted/40 px-7 py-2 text-sm">
      <Factory className="h-4 w-4 text-muted-foreground" />
      <label htmlFor="factory-selector" className="font-medium">Factory</label>
      <select id="factory-selector" className="h-8 rounded-md border bg-background px-2" value={valid} onChange={(e) => change(e.target.value)}>
        <option value="">All factories</option>
        {sites.data.map((s) => <option key={s.id} value={s.id}>{s.code}: {s.name}</option>)}
      </select>
      {name ? (
        <span className="text-xs text-muted-foreground">
          Showing {name.name}: its stock, transfers, instruments, line load, assets, quality actions and headcount.
          Orders, MRP, supplier risk and finance stay company-wide.
        </span>
      ) : (
        <span className="text-xs text-muted-foreground">Showing every factory.</span>
      )}
    </div>
  );
}
