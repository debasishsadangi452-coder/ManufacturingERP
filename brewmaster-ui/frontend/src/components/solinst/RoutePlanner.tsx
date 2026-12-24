import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";
import { apiError } from "@/lib/trackB";
import { fieldClass, solinstGet, solinstPost } from "./workflows";

interface Options {
  destinations: { id: string; label: string }[];
  sites: { code: string; name: string }[];
}
interface Route {
  order: number; destination: string; address: string; dispatches?: number[];
  allocations: { order_item_id: number; item: string; quantity: number; site: string; warehouse_id: number;
    warehouse: string; distance_km: number; days: number; eta: string; safety_stock: number }[];
  unallocated: { item: string; quantity: number }[];
}

export function RoutePlanner({ orderId, status }: { orderId: number; status: string }) {
  const client = useQueryClient();
  const { user } = useAuth();
  const [destination, setDestination] = useState("california");
  const [excluded, setExcluded] = useState("");
  const [consolidate, setConsolidate] = useState(false);
  const options = useQuery({ queryKey: ["sl-routing", orderId], queryFn: () => solinstGet<Options>(`routing/${orderId}/`) });
  const scenario = { destination, consolidate, excluded_site: excluded };
  const canApply = ["admin", "store"].includes(user?.role ?? "") && ["confirmed", "shipped"].includes(status);
  const route = useQuery({
    queryKey: ["sl-route-plan", orderId, scenario],
    queryFn: () => solinstPost<Route>(`routing/${orderId}/`, scenario),
    enabled: Boolean(options.data?.sites.length),
    retry: false,
  });
  const apply = useMutation({
    mutationFn: () => solinstPost<Route>(`routing/${orderId}/`, { ...scenario, apply: true }),
    onSuccess: (result) => {
      toast.success(`Created ${result.dispatches?.length ?? 0} pick list(s)`);
      void client.invalidateQueries({ queryKey: ["fulfil", orderId] });
      void client.invalidateQueries({ queryKey: ["sl-route-plan", orderId] });
      void client.invalidateQueries({ queryKey: ["fg-inventory"] });
    },
    onError: (error) => toast.error(apiError(error)),
  });
  if (!options.data?.sites.length) return null;
  return <Card>
    <CardHeader><CardTitle className="text-base">Multi-plant routing</CardTitle></CardHeader>
    <CardContent className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Delivery destination
          <select className={fieldClass} value={destination} onChange={event => setDestination(event.target.value)}>
            {options.data.destinations.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}
          </select>
        </label>
        <label className="text-sm">Simulate plant delay or stockout
          <select className={fieldClass} value={excluded} onChange={event => setExcluded(event.target.value)}>
            <option value="">All plants available</option>
            {options.data.sites.map(row => <option key={row.code} value={row.code}>{row.name}</option>)}
          </select>
        </label>
      </div>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={consolidate}
        onChange={event => setConsolidate(event.target.checked)} /> Ship from one warehouse</label>
      <p className="text-xs text-muted-foreground">
        Straight-line distance and estimated calendar days. Pick lists use the delivery address on the sales order.
      </p>
      {route.isError && <p role="alert" className="text-sm text-destructive">{apiError(route.error)}</p>}
      {route.isPending && <p className="text-sm text-muted-foreground">Calculating availability…</p>}
      {route.data && <>
        {route.data.address && <p className="text-sm">{route.data.address}</p>}
        <div className="overflow-x-auto"><Table>
          <TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Source</TableHead><TableHead>Qty</TableHead>
            <TableHead>Distance</TableHead><TableHead>Estimated delivery</TableHead><TableHead>Safety stock retained</TableHead>
          </TableRow></TableHeader>
          <TableBody>{route.data.allocations.map(row => <TableRow key={`${row.order_item_id}-${row.warehouse_id}`}>
            <TableCell>{row.item}</TableCell><TableCell>{row.warehouse}</TableCell><TableCell>{row.quantity}</TableCell>
            <TableCell>{row.distance_km.toLocaleString()} km</TableCell><TableCell>{row.days} days · {row.eta}</TableCell>
            <TableCell>{row.safety_stock}</TableCell>
          </TableRow>)}</TableBody>
        </Table></div>
        {route.data.unallocated.length > 0 && <p className="text-sm text-destructive">
          Unallocated · {route.data.unallocated.map(row => `${row.quantity} ${row.item}`).join(", ")}
        </p>}
        {!route.data.allocations.length && !route.data.unallocated.length && <p className="text-sm">No items are waiting for another pick list.</p>}
        {canApply && <Button disabled={apply.isPending || !route.data.allocations.length} onClick={() => apply.mutate()}>
          Create warehouse pick lists
        </Button>}
      </>}
    </CardContent>
  </Card>;
}
