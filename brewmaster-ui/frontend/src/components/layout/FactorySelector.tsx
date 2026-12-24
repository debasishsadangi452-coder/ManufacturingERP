import { Factory } from "lucide-react";
import { useFactorySelection } from "@/hooks/useFactorySelection";

export function FactorySelector() {
  const { factories, factory, selectFactory } = useFactorySelection();
  if (factories.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3 border-b bg-muted/40 px-7 py-2 text-sm">
      <Factory className="h-4 w-4 text-muted-foreground" />
      <label htmlFor="factory-selector" className="font-medium">Factory</label>
      <select id="factory-selector" className="h-8 rounded-md border bg-background px-2" value={factory?.id ?? ""}
        onChange={(e) => selectFactory(e.target.value)}>
        <option value="">All factories</option>
        {factories.map((site) => <option key={site.id} value={site.id}>{site.code}: {site.name}</option>)}
      </select>
      {factory ? (
        <span className="text-xs text-muted-foreground">
          Showing {factory.name} for factory-level data. Sales orders, MRP, supplier risk and finance cover the whole company.
        </span>
      ) : (
        <span className="text-xs text-muted-foreground">Showing every factory.</span>
      )}
    </div>
  );
}
