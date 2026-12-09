import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Circle, Printer, Route, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiError, openDocument, traceChain, type DocumentType } from "@/lib/trackB";

const SEARCH_TYPES = [
  ["sales_order", "Customer order"], ["production_plan", "Production plan"], ["production_order", "Production order"],
  ["product", "Product"], ["lot", "Batch / lot"], ["dispatch", "Dispatch"], ["invoice", "Invoice"],
  ["purchase_order", "Purchase order"], ["goods_receipt", "Goods receipt"],
];

// Records that can be re-traced from (drill-down) and the document each one prints.
const RETRACE: Record<string, string> = {
  production_order: "production_order", lot: "lot", dispatch: "dispatch", invoice: "invoice", production_plan: "production_plan",
  purchase_order: "purchase_order", goods_receipt: "goods_receipt",
};
const DOCS: Record<string, DocumentType> = {
  production_plan: "production_plan", production_order: "traveler", purchase_order: "purchase_order",
  goods_receipt: "goods_receipt", dispatch_pick: "dispatch_pick_list",
  quality_check: "qa_inspection", dispatch: "delivery_note", invoice: "invoice",
};
const HIDDEN = new Set(["link", "label", "status"]);

function fmtValue(v: any): string {
  if (v === null || v === undefined || v === "") return "";
  if (Array.isArray(v)) return v.map((x) => (typeof x === "object" ? Object.values(x).join(" ") : x)).join("; ");
  if (typeof v === "number") return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) return v.slice(0, 16).replace("T", " ");
  return String(v);
}

export default function OrderTrace() {
  // ?type=&value= lets other screens (dashboard drill-downs) open a trace directly.
  const [params] = useSearchParams();
  const initial = params.get("value") ? { type: params.get("type") || "sales_order", value: params.get("value")! } : null;
  const [type, setType] = useState(initial?.type || "sales_order");
  const [value, setValue] = useState(initial?.value || "");
  const [query, setQuery] = useState<{ type: string; value: string } | null>(initial);
  const { data, isFetching, error } = useQuery({
    queryKey: ["trace", query],
    queryFn: async () => (await traceChain(query!.type, query!.value)).data,
    enabled: !!query,
  });

  const drill = (link: any) => {
    const t = RETRACE[link.type];
    if (!t) return;
    const v = String(link.id);
    setType(t);
    setValue(v);
    setQuery({ type: t, value: link.type === "production_order" || link.type === "dispatch" ? `#${v}` : v });
  };
  const print = async (link: any) => {
    try { await openDocument(DOCS[link.type], link.id); } catch (e) { toast.error("Could not open document", { description: apiError(e) }); }
  };

  return (
    <MainLayout title="Order Traceability" subtitle="Customer order to general ledger">
    <div className="mx-auto w-full max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold"><Route className="h-6 w-6 text-primary" /> Order Traceability</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Customer Order → Plan → MRP → Purchasing → Receipt → Production → Material Issue → WIP → QA → FG → Allocation → Picking → Dispatch → Invoice → AR → Payment → GL.
        </p>
      </div>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (value.trim()) setQuery({ type, value: value.trim() }); }}>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>{SEARCH_TYPES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
        <Input className="max-w-xs" placeholder="e.g. SO-12, PRD-00004, DSP-00002, INV-7, lot code" value={value} onChange={(e) => setValue(e.target.value)} />
        <Button type="submit" disabled={isFetching}><Search className="mr-1 h-4 w-4" />Trace</Button>
      </form>

      {error && <p className="text-sm text-red-600">{apiError(error)}</p>}
      {data && data.results.length === 0 && <p className="text-sm text-muted-foreground">Nothing found for that search.</p>}

      {(data?.results || []).map((chain: any, idx: number) => (
        <Card key={idx}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {chain.customer_order
                ? `SO-${chain.customer_order.id} · ${chain.customer_order.customer} · ${chain.customer_order.status} · ${chain.customer_order.fulfilment_percent}% fulfilled`
                : "Make-to-stock production"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="relative space-y-3 border-l border-border pl-5">
              {chain.stages.map((stage: any) => (
                <li key={stage.key}>
                  <span className="absolute -left-2 mt-0.5 rounded-full bg-background">
                    {stage.complete ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
                  </span>
                  <p className="text-sm font-medium">{stage.label} <span className="text-xs text-muted-foreground">({stage.count})</span></p>
                  <div className="mt-1 space-y-1">
                    {stage.records.map((r: any, i: number) => (
                      <div key={i} className="rounded-md border border-border p-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          {RETRACE[r.link.type] ? (
                            <button type="button" className="font-medium text-primary underline-offset-2 hover:underline" onClick={() => drill(r.link)}>{r.label}</button>
                          ) : <span className="font-medium">{r.label}</span>}
                          {r.status && <Badge variant="outline">{String(r.status)}</Badge>}
                          {DOCS[r.link.type] && (
                            <Button size="sm" variant="ghost" className="h-6 px-2" onClick={() => print(r.link)}><Printer className="h-3 w-3" /></Button>
                          )}
                        </div>
                        <p className="mt-0.5 text-muted-foreground">
                          {Object.entries(r).filter(([k, v]) => !HIDDEN.has(k) && fmtValue(v) !== "")
                            .map(([k, v]) => `${k.replace(/_/g, " ")}: ${fmtValue(v)}`).join(" · ")}
                        </p>
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      ))}
    </div>
    </MainLayout>
  );
}
