import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";
import { apiError } from "@/lib/trackB";
import { fieldClass, openCalibration, solinstGet, solinstPost } from "./workflows";

interface WorkOrder {
  id: number; number: string; product: string; customer: string; due: string | null; line: string; status: string;
}
interface BuildDetail extends WorkOrder {
  components: { id: number; item: string; required: number; unit: string; lots: { number: string; quantity: number }[] }[];
  lots: { id: number; lot: string; quantity: number; qa: string }[];
  devices: { id: number; serial: string; firmware: string; certificate: number | null }[];
}

function CalibrationForm({ instrument, serial, onSaved }: { instrument: number; serial: string; onSaved: () => void }) {
  const [result, setResult] = useState("pass");
  const [due, setDue] = useState("");
  const [readings, setReadings] = useState([{ reference: "", measured: "" }]);
  const sign = useMutation({
    mutationFn: () => solinstPost<{ id: number; number: string }>(`instruments/${instrument}/calibration/`, {
      result, due_on: due, measurements: readings,
    }),
    onSuccess: (cert) => { onSaved(); toast.success(`Signed ${cert.number}`); },
    onError: (error) => toast.error(apiError(error)),
  });
  return <Card>
    <CardHeader><CardTitle className="text-base">Calibration sign-off · {serial}</CardTitle></CardHeader>
    <CardContent className="space-y-3">
      {readings.map((row, index) => <div key={index} className="grid gap-2 sm:grid-cols-2">
        <label className="text-sm">Reference pressure (kPa)
          <Input type="number" step="0.001" value={row.reference} onChange={event =>
            setReadings(rows => rows.map((value, i) => i === index ? { ...value, reference: event.target.value } : value))} />
        </label>
        <label className="text-sm">Measured pressure (kPa)
          <Input type="number" step="0.001" value={row.measured} onChange={event =>
            setReadings(rows => rows.map((value, i) => i === index ? { ...value, measured: event.target.value } : value))} />
        </label>
      </div>)}
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-sm">Result
          <select className={fieldClass} value={result} onChange={event => setResult(event.target.value)}>
            <option value="pass">Pass</option><option value="fail">Fail</option>
          </select>
        </label>
        <label className="text-sm">Next calibration date<Input type="date" value={due} onChange={event => setDue(event.target.value)} /></label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={readings.length >= 24}
          onClick={() => setReadings(rows => [...rows, { reference: "", measured: "" }])}>Add reading</Button>
        <Button disabled={!due || readings.some(row => !row.reference || !row.measured) || sign.isPending}
          onClick={() => sign.mutate()}>Sign calibration</Button>
        {sign.data && <Button variant="outline" onClick={() => openCalibration(sign.data.id)
          .catch(error => toast.error(apiError(error)))}>Print / Save certificate PDF</Button>}
      </div>
      <p className="text-xs text-muted-foreground">The signed-in technician is recorded on the calibration certificate.</p>
    </CardContent>
  </Card>;
}

export function BuildCalibration({ initialOrder = "" }: { initialOrder?: string }) {
  const client = useQueryClient();
  const { user } = useAuth();
  const [order, setOrder] = useState(initialOrder);
  const [lot, setLot] = useState("");
  const [firmware, setFirmware] = useState("");
  const [signing, setSigning] = useState<number>();
  const listing = useQuery({ queryKey: ["sl-build"], queryFn: () => solinstGet<WorkOrder[]>("build/") });
  const detail = useQuery({
    queryKey: ["sl-build", order], queryFn: () => solinstGet<BuildDetail>(`build/${order}/`), enabled: !!order,
  });
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["sl-build", order] });
    void client.invalidateQueries({ queryKey: ["sl-instruments"] });
    void client.invalidateQueries({ queryKey: ["sl-due"] });
  };
  const register = useMutation({
    mutationFn: () => solinstPost<BuildDetail>(`build/${order}/`, { lot, firmware }),
    onSuccess: data => {
      client.setQueryData(["sl-build", order], data);
      refresh();
      toast.success("Finished lot linked to the instrument register");
    },
    onError: error => toast.error(apiError(error)),
  });
  const data = detail.data;
  const selected = data?.devices.find(item => item.id === signing);
  const canBuild = ["admin", "production"].includes(user?.role ?? "");
  const canSign = ["admin", "quality"].includes(user?.role ?? "");
  return <div className="space-y-4">
    <label className="block max-w-lg text-sm">Production work order
      <select className={fieldClass} value={order} onChange={event => {
        setOrder(event.target.value); setLot(""); setSigning(undefined);
      }}>
        <option value="">Choose work order</option>
        {listing.data?.map(row => <option key={row.id} value={row.id}>{row.number} · {row.product}</option>)}
      </select>
    </label>
    {(listing.isError || detail.isError) && <p role="alert" className="text-sm text-destructive">Could not load the selected build.</p>}
    {data && <>
      <Card>
        <CardHeader><CardTitle className="text-base">{data.number} · {data.product}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm">{data.line} · {data.customer || "Stock build"} · {data.due?.slice(0, 10) || "No due date"}</p>
          <div className="overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>Component</TableHead><TableHead>Required</TableHead><TableHead>Consumed lots</TableHead></TableRow></TableHeader>
            <TableBody>{data.components.map(row => <TableRow key={row.id}>
              <TableCell>{row.item}</TableCell><TableCell>{row.required} {row.unit}</TableCell>
              <TableCell>{row.lots.map(l => `${l.number} (${l.quantity})`).join(", ") || "No consumption recorded"}</TableCell>
            </TableRow>)}</TableBody>
          </Table></div>
          {canBuild && <div className="flex flex-wrap items-end gap-2">
            <label className="text-sm">Finished lot<select className={fieldClass} value={lot} onChange={event => setLot(event.target.value)}>
              <option value="">Choose finished lot</option>
              {data.lots.map(row => <option key={row.id} value={row.id}>{row.lot} · {row.quantity} units</option>)}
            </select></label>
            <label className="text-sm">Installed firmware<Input value={firmware} maxLength={20}
              onChange={event => setFirmware(event.target.value)} /></label>
            <Button disabled={!lot || !firmware || register.isPending} onClick={() => register.mutate()}>Generate or link serials</Button>
          </div>}
          {canBuild && !data.lots.length && <p className="text-sm">Report finished output before assigning serials.</p>}
        </CardContent>
      </Card>
      {data.devices.length > 0 && <Card>
        <CardHeader><CardTitle className="text-base">Built instruments</CardTitle></CardHeader>
        <CardContent className="divide-y">{data.devices.map(row => <div key={row.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
          <strong>{row.serial}</strong><Badge variant="outline">{row.firmware || "Firmware unrecorded"}</Badge>
          {canSign && <Button size="sm" variant="outline" onClick={() => setSigning(row.id)}>Calibrate</Button>}
          {row.certificate && <Button size="sm" variant="outline" onClick={() => openCalibration(row.certificate!)
            .catch(error => toast.error(apiError(error)))}>Certificate</Button>}
        </div>)}</CardContent>
      </Card>}
      {selected && <CalibrationForm key={selected.id} instrument={selected.id} serial={selected.serial} onSaved={refresh} />}
    </>}
  </div>;
}
