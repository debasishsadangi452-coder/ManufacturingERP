import { useState, useRef } from "react";
import { Download, Upload, CheckCircle2, AlertTriangle, Loader2, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { downloadImportTemplate, importCompanyData } from "@/lib/api";

type Summary = Record<string, number>;

const SUMMARY_LABELS: Record<string, string> = {
  items: "Items",
  warehouses: "Warehouses",
  stock_entries: "Stock entries",
  vendors: "Vendors",
  vendor_prices: "Vendor prices",
  customers: "Customers",
  production_lines: "Production lines",
  recipes: "Recipes",
};

export function CompanyDataImport({ onImported }: { onImported?: () => void }) {
  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await downloadImportTemplate();
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "company_data_template.xlsx";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Could not download the template");
    } finally {
      setDownloading(false);
    }
  };

  const handleFile = async (file: File) => {
    setFileName(file.name);
    setErrors([]);
    setSummary(null);
    setUploading(true);
    try {
      const res = await importCompanyData(file);
      setSummary(res.data.summary);
      toast.success("Company data imported");
      onImported?.();
    } catch (e: any) {
      const errs = e?.response?.data?.errors || ["Upload failed. Please check the file and try again."];
      setErrors(errs);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center">
          <FileSpreadsheet className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold">Import your company data <span className="text-xs font-normal text-muted-foreground">(optional)</span></h3>
          <p className="text-sm text-muted-foreground">
            Download the Excel template, fill in your items, vendors, customers, recipes and production lines, then upload it.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={handleDownload} disabled={downloading}>
          {downloading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
          Download template
        </Button>
        <Button onClick={() => inputRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
          {fileName && !uploading ? "Upload a different file" : "Upload filled file"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xlsm"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
        />
      </div>

      {fileName && <p className="text-xs text-muted-foreground">Selected: {fileName}</p>}

      {/* Success summary */}
      {summary && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <div className="flex items-center gap-2 mb-3 text-emerald-600 font-semibold">
            <CheckCircle2 className="h-5 w-5" /> Imported successfully
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Object.entries(summary).filter(([, v]) => v > 0).map(([k, v]) => (
              <div key={k} className="rounded-lg bg-background p-2 text-center">
                <p className="text-lg font-semibold">{v}</p>
                <p className="text-[11px] text-muted-foreground">{SUMMARY_LABELS[k] || k}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Errors -> re-upload */}
      {errors.length > 0 && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          <div className="flex items-center gap-2 mb-2 text-destructive font-semibold">
            <AlertTriangle className="h-5 w-5" /> {errors.length} issue{errors.length > 1 ? "s" : ""} found — fix and re-upload
          </div>
          <ul className="space-y-1 max-h-56 overflow-auto text-sm text-destructive/90">
            {errors.map((err, i) => (
              <li key={i} className="flex gap-2"><span>•</span><span>{err}</span></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
