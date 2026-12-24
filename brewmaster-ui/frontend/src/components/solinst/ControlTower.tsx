import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fieldClass, money, solinstGet } from "./workflows";

interface Tower {
  entities: string[];
  columns: string[];
  currencies: string[];
  currency: string;
  exchange_rate: number;
  revenue: number;
  open_orders: number;
  subscriptions: number;
  pending_calibration: number;
  inventory: { sku: string; name: string; levels: { entity: string; units: number; health: string }[] }[];
  demand: { item: string; months: { month: string; units: number }[]; shortfall: number }[];
  transitions: { old: string; new: string; launch: string; on_hand: number; reserved: number; sellable: number; progress: number }[];
}

export function ControlTower() {
  const [entity, setEntity] = useState("");
  const [currency, setCurrency] = useState("USD");
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["sl-control-tower", entity, currency],
    queryFn: () => solinstGet<Tower>("control-tower/", { entity, currency }),
  });
  const data = query.data;
  const options = data ?? client.getQueryData<Tower>(["sl-control-tower", "", "USD"]);
  const tiles = data && [
    ["Net invoiced sales", money(data.revenue, data.currency)], ["Open production orders", data.open_orders],
    ["Active Cloud and SIM plans", data.subscriptions], ["Units needing calibration attention", data.pending_calibration],
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">Legal entity
          <select className={fieldClass} value={entity} onChange={(event) => setEntity(event.target.value)}>
            <option value="">All entities</option>
            {options?.entities.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm">Reporting currency
          <select className={fieldClass} value={currency} onChange={(event) => setCurrency(event.target.value)}>
            {(options?.currencies ?? ["USD"]).map((code) => <option key={code}>{code}</option>)}
          </select>
        </label>
      </div>
      {query.isError && <p role="alert" className="text-sm text-destructive">Could not load entity reporting. Check the reporting exchange rates.</p>}
      {query.isPending && <p className="text-sm text-muted-foreground">Loading entity reporting…</p>}
      {data && tiles && <>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map(([label, value]) => <Card key={label}><CardContent className="p-4">
            <p className="text-sm text-muted-foreground">{label}</p><p className="text-2xl font-semibold">{value}</p>
          </CardContent></Card>)}
        </div>
        {currency !== "USD" && <p className="text-xs text-muted-foreground">Configured reporting rate: 1 {currency} = {data.exchange_rate} USD.</p>}
        <Card>
          <CardHeader><CardTitle className="text-base">Stock by legal entity</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <Table><TableHeader><TableRow><TableHead>Product</TableHead>
              {data.columns.map((name) => <TableHead key={name}>{name}</TableHead>)}
            </TableRow></TableHeader><TableBody>
              {data.inventory.slice(0, 12).map((row) => <TableRow key={row.sku || row.name}>
                <TableCell>{row.name}<span className="ml-2 text-xs text-muted-foreground">{row.sku}</span></TableCell>
                {row.levels.map((level) => <TableCell key={level.entity}>
                  <Badge variant={level.health === "reorder" ? "destructive" : level.health === "low" ? "secondary" : "outline"}>
                    {level.units.toLocaleString()} · {level.health}
                  </Badge>
                </TableCell>)}
              </TableRow>)}
            </TableBody></Table>
          </CardContent>
        </Card>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card><CardHeader><CardTitle className="text-base">Field-season demand</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {data.demand.length === 0 && <p className="text-sm text-muted-foreground">No seasonal forecast available.</p>}
              {data.demand.map((row) => <div key={row.item} className="space-y-1.5">
                <p className="text-sm font-medium">{row.item}</p>
                {row.months.map((month) => <div key={month.month} className="grid grid-cols-[4rem_1fr_3rem] items-center gap-2 text-xs">
                  <span>{new Date(`${month.month}T00:00:00Z`).toLocaleString(undefined, { month: "short", timeZone: "UTC" })}</span>
                  <Progress value={100 * month.units / Math.max(1, ...row.months.map((m) => m.units))} aria-label={`${month.units} forecast units`} />
                  <span className="text-right">{month.units}</span>
                </div>)}
                <p className="text-xs text-muted-foreground">{row.shortfall ? `Build or buy ${row.shortfall} units ahead of demand` : "Forecast covered by stock"}</p>
              </div>)}
            </CardContent>
          </Card>
          <Card><CardHeader><CardTitle className="text-base">Product changeovers</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {data.transitions.length === 0 && <p className="text-sm text-muted-foreground">No active changeovers.</p>}
              {data.transitions.map((row) => <div key={row.old} className="space-y-2 text-sm">
                <p className="font-medium">{row.old} → {row.new}</p>
                <Progress value={row.progress} aria-label="Stock phase-out progress" />
                <p>{row.progress}% phased out · {row.sellable} available to sell · {row.reserved} protected spares</p>
                <p className="text-xs text-muted-foreground">Launch {row.launch}</p>
              </div>)}
            </CardContent>
          </Card>
        </div>
      </>}
    </div>
  );
}
