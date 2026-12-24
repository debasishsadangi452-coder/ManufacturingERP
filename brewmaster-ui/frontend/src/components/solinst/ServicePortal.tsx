import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { apiError, openDocument } from "@/lib/trackB";
import { fieldClass, openCalibration, solinstGet, solinstPost } from "./workflows";

interface SearchRow {
  id: number; serial: string; item__name: string; customer: string;
  hardware_serial__customer__name: string; site__code: string;
}
interface Device {
  serial: string; item: string; customer: string; warranty: boolean;
  events: { date: string; event: string; detail: string; certificate?: number }[];
  repairs: { id: number; number: string; status: string; issue: string; quote?: number; replacement?: number }[];
}
interface Answer { source: string; answer: string; section?: string; url?: string }
const tags = ["Pressure sensor drift", "Cable / connector", "Battery", "Recalibration"];

export function ServicePortal() {
  const client = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [device, setDevice] = useState<number>();
  const [tag, setTag] = useState(tags[0]);
  const [notes, setNotes] = useState("");
  const [charge, setCharge] = useState("");
  const [question, setQuestion] = useState("");
  const list = useQuery({
    queryKey: ["sl-service-search", term], queryFn: () => solinstGet<SearchRow[]>("service/lookup/", { q: term }),
    enabled: term.length >= 2,
  });
  const detail = useQuery({
    queryKey: ["sl-service", device], queryFn: () => solinstGet<Device>(`service/${device}/`), enabled: Boolean(device),
  });
  const refresh = () => { void client.invalidateQueries({ queryKey: ["sl-service", device] }); };
  const repair = useMutation({
    mutationFn: () => solinstPost<Device>(`service/${device}/`, { tag, notes }),
    onSuccess: data => { client.setQueryData(["sl-service", device], data); setNotes(""); toast.success("Repair request saved"); },
    onError: error => toast.error(apiError(error)),
  });
  const document = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "quote" | "replacement" }) => solinstPost<{ id: number }>(
      `service/${device}/repairs/${id}/document/`, action === "quote" ? { action, charge } : { action },
    ),
    onSuccess: () => { refresh(); toast.success("Document created"); },
    onError: error => toast.error(apiError(error)),
  });
  const ask = useMutation({
    mutationFn: () => solinstPost<{ answers: Answer[] }>("service/manual/", { question }),
    onError: error => toast.error(apiError(error)),
  });
  const data = detail.data;
  const canQuote = ["admin", "sales"].includes(user?.role ?? "");
  return <div className="space-y-4">
    <form className="flex max-w-2xl gap-2" onSubmit={event => {
      event.preventDefault(); setTerm(search.trim()); setDevice(undefined);
    }}>
      <Input aria-label="Serial number, customer or repair number" placeholder="Search serial number, customer or RMA"
        value={search} onChange={event => setSearch(event.target.value)} />
      <Button disabled={search.trim().length < 2}>Search</Button>
    </form>
    {list.isError && <p role="alert" className="text-sm text-destructive">{apiError(list.error)}</p>}
    {list.data?.length === 0 && <p className="text-sm text-muted-foreground">No matching instruments.</p>}
    {list.data && list.data.length > 0 && <div className="flex flex-wrap gap-2">
      {list.data.map(row => <Button key={row.id} variant={device === row.id ? "default" : "outline"}
        onClick={() => setDevice(row.id)}>{row.serial} · {row.item__name}</Button>)}
    </div>}
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        {data && <Card>
          <CardHeader><CardTitle className="text-base">{data.serial} · {data.item}</CardTitle></CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">{data.customer || "Customer unrecorded"}</p>
            <ol className="space-y-3 border-l pl-4">
              {data.events.map((row, index) => <li key={`${row.date}-${index}`} className="text-sm">
                <p className="font-medium">{row.event} · {row.date}</p><p>{row.detail}</p>
                {row.certificate && <button className="text-primary underline" onClick={() => openCalibration(row.certificate!)
                  .catch(error => toast.error(apiError(error)))}>Open calibration certificate</button>}
              </li>)}
            </ol>
          </CardContent>
        </Card>}
      </div>
      <div className="space-y-4">
        {data && <Card>
          <CardHeader><CardTitle className="text-base">Repair requests</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <label className="block text-sm">Failure mode
              <select className={fieldClass} value={tag} onChange={event => setTag(event.target.value)}>
                {tags.map(value => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label className="block text-sm">Notes<textarea className={fieldClass} value={notes}
              onChange={event => setNotes(event.target.value)} /></label>
            <Button disabled={repair.isPending} onClick={() => repair.mutate()}>Log repair</Button>
            {data.repairs.map(row => <div key={row.id} className="space-y-2 border-t pt-3 text-sm">
              <p className="font-medium">{row.number} · {row.status.replace(/_/g, " ")}</p>
              {row.quote && <Button size="sm" variant="outline" onClick={() => openDocument("quotation", row.quote!)
                .catch(error => toast.error(apiError(error)))}>Print repair quote</Button>}
              {row.replacement && <Link className="text-primary underline" to="/sales">Replacement SO-{row.replacement}</Link>}
              {canQuote && row.status !== "cancelled" && <div className="flex flex-wrap items-end gap-2">
                {!row.quote && <>
                  <label className="text-xs">Repair charge (USD)
                    <Input className="w-32" type="number" min="0.01" step="0.01" value={charge} onChange={event => setCharge(event.target.value)} />
                  </label>
                  <Button size="sm" variant="outline" disabled={Number(charge) <= 0 || document.isPending}
                    onClick={() => document.mutate({ id: row.id, action: "quote" })}>Create repair quote</Button>
                </>}
                {data.warranty && !row.replacement && <Button size="sm" variant="outline" disabled={document.isPending}
                  onClick={() => document.mutate({ id: row.id, action: "replacement" })}>Create warranty replacement order</Button>}
              </div>}
            </div>)}
          </CardContent>
        </Card>}
        <Card>
          <CardHeader><CardTitle className="text-base">Product manual answers</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <form className="flex gap-2" onSubmit={event => { event.preventDefault(); ask.mutate(); }}>
              <Input aria-label="Product manual question" placeholder="Barometric compensation for Levelogger 6"
                value={question} onChange={event => setQuestion(event.target.value)} />
              <Button disabled={question.trim().length < 3 || ask.isPending}>Ask</Button>
            </form>
            {ask.data?.answers.length === 0 && <p className="text-sm text-muted-foreground">No matching note in the product knowledge base.</p>}
            {ask.data?.answers.map(answer => <div key={answer.source} className="space-y-1 border-t pt-2 text-sm">
              <p>{answer.answer}</p>
              {answer.url ? <a href={answer.url} target="_blank" rel="noreferrer" className="text-primary underline">
                {answer.section || answer.source}</a> : <p className="text-xs text-muted-foreground">{answer.source}</p>}
            </div>)}
          </CardContent>
        </Card>
      </div>
    </div>
  </div>;
}
