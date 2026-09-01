import { Package } from "lucide-react";

interface TopItem {
  name: string;
  quantity: number;
  unit: string;
}

interface TopItemsProps {
  items: TopItem[];
}

export function TopItems({ items }: TopItemsProps) {
  return (
    <div className="rounded-lg border border-border bg-white shadow-sm dark:bg-card">
      <div className="px-5 py-4 border-b border-border">
        <p className="text-base font-semibold text-foreground">Top Items</p>
        <p className="text-sm text-muted-foreground mt-0.5">By stock on hand</p>
      </div>
      <div className="divide-y divide-border">
        {items.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">No items yet</div>
        ) : (
          items.map((item) => (
            <div key={item.name} className="flex items-center gap-3 px-5 py-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                <Package className="h-4 w-4 text-muted-foreground" />
              </div>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{item.name}</span>
              <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-foreground">
                {item.quantity.toLocaleString()} <span className="text-xs font-normal text-muted-foreground">{item.unit}</span>
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
