import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiError, openDocument } from "@/lib/trackB";
import { fieldClass, money, solinstGet, solinstPost } from "./workflows";

type Customer = { id: number; name: string };
type Configuration = { sondes: Record<string, { ports: number }>; sensors: Record<string, number>; cable_choices: number[] };
type Estimate = {
  valid: boolean; problems: string[]; lines: { description: string; amount: number }[];
  weight_kg: number; lead_time_days: number; quantity: number; total: number; unit_price: number;
};
type Quote = { id: number; number: string };
type Order = { order_id: number; reference: string; status: string; customer: string };

export function ConfigQuote({ customers, canOrder }: { customers: Customer[]; canOrder: boolean }) {
  const client = useQueryClient();
  const [sonde, setSonde] = useState("Manta+ 20");
  const [sensors, setSensors] = useState(["pH"]);
  const [cable, setCable] = useState("30");
  const [quantity, setQuantity] = useState("1");
  const [customer, setCustomer] = useState("");
  const [telemetry, setTelemetry] = useState(false);
  const [cloud, setCloud] = useState(false);
  const config = useQuery({ queryKey: ["sl-config"], queryFn: () => solinstGet<Configuration>("quote-config/") });
  const options = { sonde, sensors, cable_m: cable, quantity, telemetry, cloud };
  const validInput = Number(cable) >= 0 && cable !== "" && Number(quantity) > 0;
  const estimate = useQuery({
    queryKey: ["sl-quote-estimate", options],
    queryFn: () => solinstPost<Estimate>("quote-config/", options),
    enabled: validInput,
    retry: false,
  });
  const selectionKey = JSON.stringify({ ...options, customer });
  const [saved, setSaved] = useState<{ key: string; quote: Quote }>();
  const quote = saved?.key === selectionKey ? saved.quote : undefined;
  const draft = useMutation({
    mutationFn: () => solinstPost<Quote>("quote-config/draft/", { ...options, customer }),
    onSuccess: (result) => {
      setSaved({ key: selectionKey, quote: result });
      void client.invalidateQueries({ queryKey: ["quotations"] });
      toast.success(`Saved ${result.number}`);
    },
    onError: (error) => toast.error(apiError(error)),
  });
  const convert = useMutation({
    mutationFn: () => quote
      ? solinstPost<Order>(`quote-config/draft/${quote.id}/convert/`)
      : solinstPost<Order>("quote-config/order/", { ...options, customer }),
    onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: ["sales-orders"] });
      toast.success(`${result.reference} · ${result.status.replace(/_/g, " ")}`);
    },
    onError: (error) => toast.error(apiError(error)),
  });
  const toggle = (sensor: string) => setSensors(current => current.includes(sensor)
    ? current.filter(value => value !== sensor) : [...current, sensor]);
  return <div className="grid gap-4 lg:grid-cols-2">
    <Card>
      <CardHeader><CardTitle className="text-base">Eureka sonde configurator</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <label className="block text-sm">Instrument family
          <select className={fieldClass} value={sonde} onChange={event => setSonde(event.target.value)}>
            {Object.keys(config.data?.sondes ?? {}).map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">Cable length (m)
            <Input type="number" list="solinst-cables" min={1} value={cable} onChange={event => setCable(event.target.value)} />
            <datalist id="solinst-cables">{config.data?.cable_choices.map(length => <option key={length} value={length} />)}</datalist>
          </label>
          <label className="text-sm">Quantity
            <Input type="number" min={1} value={quantity} onChange={event => setQuantity(event.target.value)} />
          </label>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Sensor slots · {sensors.length} of {config.data?.sondes[sonde]?.ports ?? "—"}</legend>
          <div className="flex flex-wrap gap-2">
            {Object.keys(config.data?.sensors ?? {}).map(name =>
              <Button key={name} size="sm" type="button" variant={sensors.includes(name) ? "default" : "outline"}
                aria-pressed={sensors.includes(name)} onClick={() => toggle(name)}>{name}</Button>)}
          </div>
        </fieldset>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={telemetry} onChange={event => {
          setTelemetry(event.target.checked);
          if (!event.target.checked) setCloud(false);
        }} /> Add LevelSender 5</label>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={cloud} disabled={!telemetry}
          onChange={event => setCloud(event.target.checked)} /> Include one year of Cloud and SIM service</label>
      </CardContent>
    </Card>
    <Card>
      <CardHeader><CardTitle className="text-base">Configuration and pricing</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {estimate.isError && <p role="alert" className="text-sm text-destructive">{apiError(estimate.error)}</p>}
        {validInput && estimate.isFetching && <p className="text-sm text-muted-foreground">Updating configuration…</p>}
        {estimate.data && <div className="space-y-2 text-sm">
          <Badge variant={estimate.data.valid ? "default" : "destructive"}>
            {estimate.data.valid ? "Valid configuration" : "Check compatibility"}
          </Badge>
          {estimate.data.problems.map(problem => <p key={problem} className="text-destructive">{problem}</p>)}
          {estimate.data.lines.map(line => <div key={line.description} className="flex justify-between gap-2">
            <span>{line.description}</span><span>{money(line.amount)}</span>
          </div>)}
          <div className="flex justify-between border-t pt-2 font-semibold">
            <span>Total for {estimate.data.quantity}</span><span>{money(estimate.data.total)}</span>
          </div>
          <p className="text-muted-foreground">Estimated weight {estimate.data.weight_kg} kg · Lead time {estimate.data.lead_time_days} days</p>
        </div>}
        {cloud && <p className="text-sm text-muted-foreground">The quote includes the service offer. Activate Cloud billing for each serial after the hardware order is fulfilled.</p>}
        {canOrder && <>
          <label className="block text-sm">Customer for the quote
            <select className={fieldClass} value={customer} onChange={event => setCustomer(event.target.value)}>
              <option value="">Choose customer</option>
              {customers.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={!customer || !estimate.data?.valid || draft.isPending || !!quote}
              onClick={() => draft.mutate()}>Save draft quote</Button>
            {quote && <Button variant="outline" onClick={() => openDocument("quotation", quote.id)
              .catch(error => toast.error(apiError(error)))}>Print / Save quote PDF</Button>}
            <Button disabled={!customer || !estimate.data?.valid || convert.isPending}
              onClick={() => convert.mutate()}>Create order for approval</Button>
          </div>
          {quote && <p className="text-sm">{quote.number}</p>}
          {convert.data && <Link to="/sales" className="text-sm text-primary underline">{convert.data.reference} in Sales</Link>}
        </>}
      </CardContent>
    </Card>
  </div>;
}
