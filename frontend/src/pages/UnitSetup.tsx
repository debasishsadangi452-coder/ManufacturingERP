import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { getUnits, getUnitsNeedingReview, setItemUnits } from "@/lib/api";
import { MainLayout } from "@/components/layout/MainLayout";

// The backfill review queue: items whose legacy free-text unit didn't map to a
// real unit of measure (litre, sheet, bottle, kit…). An admin assigns the
// correct base unit so stock and recipes reconcile.
export default function UnitSetup() {
  const queryClient = useQueryClient();

  const { data: units = [] } = useQuery({
    queryKey: ["units"],
    queryFn: async () => (await getUnits()).data,
  });

  const { data: needsReview = [], isLoading } = useQuery({
    queryKey: ["units-needs-review"],
    queryFn: async () => (await getUnitsNeedingReview()).data,
  });

  const assignMutation = useMutation({
    mutationFn: ({ id, unitId }: { id: number; unitId: number }) =>
      setItemUnits(id, unitId, unitId),
    onSuccess: () => {
      toast.success("Unit assigned");
      queryClient.invalidateQueries({ queryKey: ["units-needs-review"] });
    },
    onError: () => toast.error("Could not assign unit"),
  });

  return (
    <MainLayout title="Unit of Measure Setup">
      <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
        <div>
          <p className="text-sm text-muted-foreground mt-1">
            These items came in without a recognized unit. Assign each a base unit so
            quantities convert correctly across purchasing, stock, and recipes
            (grams ↔ ounces ↔ pounds).
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Items needing a unit ({needsReview.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Loading…</p>
            ) : needsReview.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground space-y-2">
                <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-500 opacity-70" />
                <p className="text-sm">Every item has a unit assigned.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {needsReview.map((item: any) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 border border-border rounded-lg p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        was: <span className="font-mono">{item.legacy_unit || "—"}</span>
                        {item.sku && <span> · {item.sku}</span>}
                      </p>
                    </div>
                    <Select
                      onValueChange={(val) =>
                        assignMutation.mutate({ id: item.id, unitId: Number(val) })
                      }
                    >
                      <SelectTrigger className="h-9 w-40 shrink-0">
                        <SelectValue placeholder="Assign unit" />
                      </SelectTrigger>
                      <SelectContent>
                        {units.map((u: any) => (
                          <SelectItem key={u.id} value={u.id.toString()}>
                            {u.code} — {u.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
