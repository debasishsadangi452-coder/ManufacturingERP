import { useQuery } from "@tanstack/react-query";
import { Download, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getDocumentData, type DocData } from "@/lib/erpExtras";
import { apiError, downloadDocument, openDocument, type DocumentType } from "@/lib/trackB";

/** A system document laid out as digital tables: header facts, line tables, totals. */
export function DocumentSheet({ doc }: { doc: DocData }) {
  return (
    <div className="space-y-5 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
        <div>
          <p className="text-base font-semibold text-foreground">{doc.company}</p>
          {doc.subtitle && <p className="text-xs text-muted-foreground">{doc.subtitle}</p>}
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{doc.title}</p>
          <p className="text-base font-semibold text-foreground">{doc.number}</p>
          {doc.status && <Badge variant="outline" className="mt-1 text-[10px] uppercase">{doc.status}</Badge>}
        </div>
      </div>

      {doc.meta.length > 0 && (
        <div className="overflow-hidden rounded-md border border-border">
          <table className="w-full text-left">
            <tbody className="divide-y divide-border">
              {doc.meta.filter(([, value]) => value !== null && value !== "").map(([label, value]) => (
                <tr key={label}>
                  <th className="w-1/3 bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground">{label}</th>
                  <td className="px-3 py-1.5 text-foreground">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {doc.tables.map((table) => (
        <div key={table.title}>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{table.title}</p>
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-muted/40">
                  {table.columns.map((col) => (
                    <th key={col.label} className={`px-3 py-2 text-[11px] font-semibold uppercase text-muted-foreground ${col.num ? "text-right" : ""}`}>{col.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {table.rows.length === 0 ? (
                  <tr><td colSpan={table.columns.length} className="px-3 py-4 text-center text-muted-foreground">No lines.</td></tr>
                ) : table.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className={`px-3 py-2 text-foreground ${cell.num ? "text-right tabular-nums" : ""}`}>{cell.value ?? ""}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {doc.totals.length > 0 && (
        <table className="ml-auto w-full max-w-xs">
          <tbody>
            {doc.totals.map(([label, value], i) => (
              <tr key={label} className={i === doc.totals.length - 1 ? "border-t border-border font-semibold" : ""}>
                <td className="py-1 pr-4 text-muted-foreground">{label}</td>
                <td className="py-1 text-right tabular-nums text-foreground">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {doc.notes.map((note, i) => <p key={i} className="text-xs text-muted-foreground">{note}</p>)}
      {doc.references && <p className="border-t border-border pt-2 text-[11px] text-muted-foreground">{doc.references}</p>}
    </div>
  );
}

/** Loads one document and shows it in place, with print and download. */
export function DocumentViewer({ type, id, downloadName }: { type: DocumentType; id: number; downloadName?: string }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["document", type, id],
    queryFn: async () => (await getDocumentData(type, id)).data,
  });

  const act = (fn: () => Promise<unknown>) => fn().catch((e) => toast.error("Could not open document", { description: apiError(e) }));

  return (
    <div className="space-y-3">
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => act(() => openDocument(type, id))}>
          <Printer className="h-3.5 w-3.5" /> Print
        </Button>
        <Button size="sm" variant="outline" className="h-8 gap-1.5"
          onClick={() => act(() => downloadDocument(type, id, downloadName || `${type}-${id}`))}>
          <Download className="h-3.5 w-3.5" /> Download
        </Button>
      </div>
      {isLoading ? <p className="py-10 text-center text-sm text-muted-foreground">Loading document…</p>
        : error ? <p className="py-10 text-center text-sm text-destructive">{apiError(error)}</p>
        : data ? <DocumentSheet doc={data} /> : null}
    </div>
  );
}
