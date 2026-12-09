import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText, Loader2, Printer, Search, X } from "lucide-react";
import { toast } from "sonner";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DocumentViewer } from "@/components/documents/DocumentViewer";
import { getDocumentRegister, type RegisterEntry } from "@/lib/erpExtras";
import { apiError, downloadDocument, openDocument, type DocumentType } from "@/lib/trackB";
import { cn } from "@/lib/utils";

/** Every document the system issues, in one place: browse by section, read it
 *  in place as a table, or print / download it. */
const AIReports = () => {
  const { data: sections = [], isLoading, error } = useQuery({
    queryKey: ["document-register"],
    queryFn: async () => (await getDocumentRegister()).data,
  });
  const [section, setSection] = useState("all");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [open, setOpen] = useState<RegisterEntry | null>(null);

  const all = useMemo(() => sections.flatMap((s) => s.documents.map((d) => ({ ...d, section: s.section }))), [sections]);
  const types = useMemo(
    () => Array.from(new Map(all.filter((d) => section === "all" || d.section === section).map((d) => [d.type, d.label]))),
    [all, section],
  );
  const needle = search.trim().toLowerCase();
  const rows = all.filter((d) =>
    (section === "all" || d.section === section) && (type === "all" || d.type === type) &&
    (!needle || [d.number, d.party, d.label, d.status].some((v) => (v || "").toLowerCase().includes(needle))));

  const act = (fn: () => Promise<unknown>) => fn().catch((e) => toast.error("Could not open document", { description: apiError(e) }));

  return (
    <MainLayout title="AI Reports" subtitle="Every document the system has issued, in one place">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          {["all", ...sections.map((s) => s.section)].map((name) => (
            <Button key={name} size="sm" variant={section === name ? "default" : "outline"} className="h-8 rounded-full px-3 text-xs capitalize"
              onClick={() => { setSection(name); setType("all"); }}>
              {name === "all" ? "All documents" : name}
              <span className="ml-1.5 opacity-70">
                {name === "all" ? all.length : sections.find((s) => s.section === name)?.documents.length}
              </span>
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="h-9 pl-9" placeholder="Search number, customer, supplier or status" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="h-9 rounded-md border border-border bg-background px-3 text-sm" value={type} onChange={(e) => setType(e.target.value)} aria-label="Document type">
            <option value="all">All types</option>
            {types.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>

        <div className={cn("grid gap-5", open ? "xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]" : "")}>
          <Card variant="glass" className="overflow-hidden border-border/70">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    {["Document", "Number", "Date", "Party", "Status", ""].map((h) => (
                      <th key={h} className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {isLoading ? (
                    <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Loading documents…</td></tr>
                  ) : error ? (
                    <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-destructive">{apiError(error)}</td></tr>
                  ) : rows.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">No documents match.</td></tr>
                  ) : rows.map((d) => {
                    const active = open?.type === d.type && open.id === d.id;
                    return (
                      <tr key={`${d.type}-${d.id}`} className={cn("cursor-pointer transition-colors hover:bg-muted/30", active && "bg-primary/5")}
                        onClick={() => setOpen(active ? null : d)}>
                        <td className="px-4 py-3 text-sm text-foreground"><FileText className="mr-2 inline h-3.5 w-3.5 text-muted-foreground" />{d.label}</td>
                        <td className="px-4 py-3 text-sm font-medium text-primary">{d.number}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{d.date || "—"}</td>
                        <td className="px-4 py-3 text-sm text-foreground">{d.party || "—"}</td>
                        <td className="px-4 py-3">{d.status && <Badge variant="outline" className="text-[10px]">{d.status}</Badge>}</td>
                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <Button size="icon" variant="ghost" className="h-8 w-8" title="Print" onClick={() => act(() => openDocument(d.type as DocumentType, d.id))}>
                            <Printer className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8" title="Download"
                            onClick={() => act(() => downloadDocument(d.type as DocumentType, d.id, `${d.label}-${d.number}`.replace(/\s+/g, "_")))}>
                            <Download className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {open && (
            <Card variant="glass" className="h-fit border-border/70 p-5">
              <div className="mb-3 flex items-start justify-between">
                <p className="text-sm font-semibold text-foreground">{open.label} · {open.number}</p>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setOpen(null)} aria-label="Close preview"><X className="h-4 w-4" /></Button>
              </div>
              <DocumentViewer type={open.type as DocumentType} id={open.id} downloadName={`${open.label}-${open.number}`.replace(/\s+/g, "_")} />
            </Card>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default AIReports;
