import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

interface InventoryRow {
  name: string;
  quantity: number;
  unit: string;
  status: "ok" | "low" | "critical";
}

interface InventoryTableProps {
  items: InventoryRow[];
}

const statusBadge: Record<InventoryRow["status"], string> = {
  ok: "bg-emerald-50 text-emerald-700 border-emerald-200",
  low: "bg-amber-50 text-amber-700 border-amber-200",
  critical: "bg-red-50 text-red-700 border-red-200",
};

const statusLabel: Record<InventoryRow["status"], string> = {
  ok: "In Stock",
  low: "Low Stock",
  critical: "Critical",
};

export function InventoryTable({ items }: InventoryTableProps) {
  const navigate = useNavigate();

  return (
    <div className="rounded-lg border border-border bg-white shadow-sm dark:bg-card">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div>
          <p className="text-base font-semibold text-foreground">Inventory Summary</p>
          <p className="text-sm text-muted-foreground mt-0.5">Stock vs. reorder levels</p>
        </div>
        <button
          onClick={() => navigate("/inventory")}
          className="text-xs font-semibold text-primary hover:underline"
        >
          View all
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="px-5 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Product</th>
              <th className="px-5 py-2.5 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Stock</th>
              <th className="px-5 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Unit</th>
              <th className="px-5 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-muted-foreground">No inventory data yet</td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.name} className="hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-2.5 font-medium text-foreground">{item.name}</td>
                  <td className="px-5 py-2.5 text-right font-mono tabular-nums text-foreground">{item.quantity.toLocaleString()}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{item.unit}</td>
                  <td className="px-5 py-2.5">
                    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold", statusBadge[item.status])}>
                      {statusLabel[item.status]}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
