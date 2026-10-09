import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Search, Loader2, Layers, Boxes, Package, GitBranch, Trash2, X,
} from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { getItems, getBOMs, createBOM, addBOMLine, removeBOMLine, explodeBOM } from "@/lib/api";

// Semi-Finished goods are stored as "intermediate"; "semi_finished" is a legacy
// alias for the same category. Treat both as semi-finished everywhere.
const isSemiFinishedCat = (cat?: string) => cat === "intermediate" || cat === "semi_finished";

interface BOMLineItem {
  id: number;
  raw_material: number;
  raw_material_name: string;
  raw_material_unit: string;
  raw_material_category: string;
  quantity: number;
  unit: string;
  unit_of_measure?: number | null;
}

interface BOMItem {
  id: number;
  finished_good: number;
  finished_good_name: string;
  finished_good_category: "semi_finished" | "finished_good" | string;
  is_active: boolean;
  version: number;
  status: string;
  created_at: string;
  updated_at: string;
  lines: BOMLineItem[];
}

/**
 * BomManager — the single Bill of Materials editor for the whole ERP.
 *
 * BOM is the one source of truth for a product's components (Inventory, MRP,
 * costing and production execution all read it). This self-contained component
 * owns its own queries, mutations and modals so it can be rendered from any
 * page; today it lives under Production. `canModify` gates create/edit actions.
 */
export default function BomManager({ canModify = false }: { canModify?: boolean }) {
  const queryClient = useQueryClient();

  const { data: items = [] } = useQuery({
    queryKey: ["items"],
    queryFn: async () => (await getItems()).data,
  });
  const { data: boms = [], isLoading: bomsLoading } = useQuery<BOMItem[]>({
    queryKey: ["boms"],
    queryFn: async () => (await getBOMs()).data,
  });

  const [bomSearchQuery, setBomSearchQuery] = useState("");
  const [bomClassificationFilter, setBomClassificationFilter] =
    useState<"all" | "semi_finished" | "finished_good">("all");
  const [showCreateBOMModal, setShowCreateBOMModal] = useState(false);
  const [selectedBOMParent, setSelectedBOMParent] = useState<string>("");
  const [showAddComponentModal, setShowAddComponentModal] = useState(false);
  const [targetBOMForComponent, setTargetBOMForComponent] = useState<BOMItem | null>(null);
  const [bomComponentForm, setBomComponentForm] = useState({ raw_material_id: "", quantity: "", unit: "" });
  const [showExplodeModal, setShowExplodeModal] = useState(false);
  const [explodeTargetBOM, setExplodeTargetBOM] = useState<BOMItem | null>(null);
  const [explodedTree, setExplodedTree] = useState<any | null>(null);
  const [isExploding, setIsExploding] = useState(false);

  const createBOMMutation = useMutation({
    mutationFn: (data: { finished_good: number }) => createBOM(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["boms"] });
      toast.success("BOM Created", { description: "Bill of Materials successfully initialized." });
      setShowCreateBOMModal(false);
      setSelectedBOMParent("");
    },
    onError: (err: any) => {
      const errorMsg = err?.response?.data?.error || err?.response?.data?.finished_good?.[0] || "Failed to create BOM";
      toast.error("BOM Creation Failed", { description: String(errorMsg) });
    },
  });

  const addBOMLineMutation = useMutation({
    mutationFn: ({ bomId, data }: { bomId: number; data: { raw_material_id: number; quantity: number; unit: string } }) =>
      addBOMLine(bomId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["boms"] });
      toast.success("Component Added", { description: "BOM line added successfully." });
      setShowAddComponentModal(false);
      setTargetBOMForComponent(null);
      setBomComponentForm({ raw_material_id: "", quantity: "", unit: "" });
    },
    onError: (err: any) => {
      const errorMsg = err?.response?.data?.error || err?.response?.data?.quantity?.[0] || "Failed to add component";
      toast.error("Component Addition Failed", { description: String(errorMsg) });
    },
  });

  const removeBOMLineMutation = useMutation({
    mutationFn: ({ bomId, lineId }: { bomId: number; lineId: number }) => removeBOMLine(bomId, lineId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["boms"] });
      toast.success("Component Removed", { description: "BOM line removed successfully." });
    },
    onError: (err: any) => {
      toast.error("Component Removal Failed", { description: String(err?.response?.data?.error || "Failed to remove component") });
    },
  });

  const handleExplodeBOM = async (bom: BOMItem) => {
    setExplodeTargetBOM(bom);
    setShowExplodeModal(true);
    setIsExploding(true);
    try {
      const res = await explodeBOM(bom.id);
      setExplodedTree(res.data);
    } catch (err: any) {
      toast.error("Failed to explode BOM tree", { description: err?.response?.data?.error || "Unknown error" });
    } finally {
      setIsExploding(false);
    }
  };

  const eligibleBOMParents = useMemo(() => items.filter((item: any) => {
    const cat = item.category || item.erp_classification;
    return cat === "finished_good" || isSemiFinishedCat(cat);
  }), [items]);

  const existingBOMParentIds = useMemo(() => new Set(boms.map((b) => b.finished_good)), [boms]);

  const eligibleBOMComponents = useMemo(() => {
    if (!targetBOMForComponent) return [];
    return items.filter((item: any) => {
      const cat = item.category || item.erp_classification;
      const isEligibleCat = cat === "raw_material" || isSemiFinishedCat(cat);
      return isEligibleCat && item.id !== targetBOMForComponent.finished_good;
    });
  }, [items, targetBOMForComponent]);

  const filteredBOMs = useMemo(() => boms.filter((bom) => {
    const query = bomSearchQuery.trim().toLowerCase();
    const matchesSearch = !query
      || bom.finished_good_name?.toLowerCase().includes(query)
      || bom.lines?.some((l) => l.raw_material_name?.toLowerCase().includes(query));
    const matchesClass = bomClassificationFilter === "all"
      || (bomClassificationFilter === "semi_finished"
        ? isSemiFinishedCat(bom.finished_good_category)
        : bom.finished_good_category === bomClassificationFilter);
    return matchesSearch && matchesClass;
  }), [boms, bomSearchQuery, bomClassificationFilter]);

  const sfgBOMCount = boms.filter((b) => isSemiFinishedCat(b.finished_good_category)).length;
  const fgBOMCount = boms.filter((b) => b.finished_good_category === "finished_good").length;
  const totalComponentsCount = boms.reduce((acc, b) => acc + (b.lines?.length || 0), 0);

  return (
    <AnimatePresence mode="wait">
      <motion.div key="bom-manager" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card variant="glass" className="p-5 border-blue-500/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total BOMs</p>
                <h4 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">{boms.length}</h4>
                <p className="text-[10px] text-slate-500 mt-0.5">Active Bills of Materials</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600"><Layers className="h-5 w-5" /></div>
            </div>
          </Card>
          <Card variant="glass" className="p-5 border-amber-500/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-500">Level 1: SFG BOMs</p>
                <h4 className="text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400 mt-1">{sfgBOMCount}</h4>
                <p className="text-[10px] text-slate-500 mt-0.5">RM / Ingredients → SFG</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600"><Boxes className="h-5 w-5" /></div>
            </div>
          </Card>
          <Card variant="glass" className="p-5 border-emerald-500/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500">Level 2: FG BOMs</p>
                <h4 className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 mt-1">{fgBOMCount}</h4>
                <p className="text-[10px] text-slate-500 mt-0.5">SFG + Packaging → FG</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600"><Package className="h-5 w-5" /></div>
            </div>
          </Card>
          <Card variant="glass" className="p-5 border-slate-500/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Components</p>
                <h4 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">{totalComponentsCount}</h4>
                <p className="text-[10px] text-slate-500 mt-0.5">Configured BOM lines</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-slate-500/10 flex items-center justify-center text-slate-600"><GitBranch className="h-5 w-5" /></div>
            </div>
          </Card>
        </div>

        {/* Filter & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900/50 p-4 rounded-xl border border-blue-50 dark:border-blue-900/20">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-lg">
              {[
                { id: "all", label: "All BOMs", count: boms.length },
                { id: "semi_finished", label: "Level 1: SFG", count: sfgBOMCount },
                { id: "finished_good", label: "Level 2: FG", count: fgBOMCount },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setBomClassificationFilter(f.id as any)}
                  className={cn(
                    "px-3 py-1.5 rounded-md text-xs font-semibold transition-all",
                    bomClassificationFilter === f.id
                      ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  )}
                >
                  {f.label} ({f.count})
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input
                placeholder="Filter BOM or component..."
                value={bomSearchQuery}
                onChange={(e) => setBomSearchQuery(e.target.value)}
                className="pl-9 h-8 w-60 bg-slate-50 dark:bg-slate-950 text-xs rounded-lg border-slate-200 dark:border-slate-800"
              />
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>Showing {filteredBOMs.length} of {boms.length} BOMs</span>
            {canModify && (
              <Button size="sm" onClick={() => setShowCreateBOMModal(true)} className="h-8 gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm">
                <Plus className="h-3.5 w-3.5" /> Create BOM
              </Button>
            )}
          </div>
        </div>

        {/* Grid */}
        {bomsLoading ? (
          <div className="py-24 text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600 mb-3" />
            <p className="text-xs text-muted-foreground">Loading Bills of Materials...</p>
          </div>
        ) : filteredBOMs.length === 0 ? (
          <Card variant="glass" className="py-24 text-center border-dashed border-2">
            <Layers className="h-12 w-12 mx-auto text-slate-300 dark:text-slate-700 mb-4" />
            <h4 className="text-base font-semibold text-slate-900 dark:text-white">No Bills of Materials found</h4>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1 mb-4">
              {bomSearchQuery || bomClassificationFilter !== "all"
                ? "No BOMs match the active filter criteria. Try clearing filters."
                : "Create your first BOM to establish two-level component links between Raw Materials, Semi-Finished products, and Finished Goods."}
            </p>
            {canModify && (
              <Button onClick={() => setShowCreateBOMModal(true)} className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold">
                <Plus className="mr-2 h-4 w-4" /> Create New BOM
              </Button>
            )}
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {filteredBOMs.map((bom) => {
              const isSFG = isSemiFinishedCat(bom.finished_good_category);
              return (
                <Card key={bom.id} variant="glass" className={cn(
                  "group overflow-hidden border transition-all duration-300 hover:shadow-lg flex flex-col justify-between",
                  isSFG ? "hover:border-amber-500/40 border-amber-500/20" : "hover:border-emerald-500/40 border-emerald-500/20"
                )}>
                  <div>
                    <CardHeader className="p-5 bg-slate-50/60 dark:bg-slate-900/60 border-b border-border">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <CardTitle className="text-base font-bold tracking-tight text-slate-900 dark:text-white">{bom.finished_good_name}</CardTitle>
                            {isSFG ? (
                              <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-[10px] font-bold uppercase tracking-wider">Level 1: SFG</Badge>
                            ) : (
                              <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider">Level 2: FG</Badge>
                            )}
                            <Badge variant="outline" className="text-[10px] font-semibold">v{bom.version}</Badge>
                            {bom.is_active ? (
                              <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">Active</Badge>
                            ) : (
                              <Badge variant="outline" className="text-slate-400 text-[10px]">Inactive</Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-2">
                            <span>BOM #{bom.id.toString().padStart(4, "0")}</span><span>•</span>
                            <span>Status: <strong className="uppercase font-semibold">{bom.status}</strong></span><span>•</span>
                            <span>{bom.lines?.length || 0} component{(bom.lines?.length || 0) === 1 ? "" : "s"}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button size="sm" variant="outline" onClick={() => handleExplodeBOM(bom)} className="h-8 gap-1.5 text-xs text-slate-600 dark:text-slate-300" title="View multi-level explosion tree">
                            <GitBranch className="h-3.5 w-3.5" /> Explode
                          </Button>
                          {canModify && (
                            <Button size="sm" onClick={() => { setTargetBOMForComponent(bom); setBomComponentForm({ raw_material_id: "", quantity: "", unit: "" }); setShowAddComponentModal(true); }} className="h-8 gap-1 text-xs bg-blue-600 hover:bg-blue-700 text-white font-semibold">
                              <Plus className="h-3.5 w-3.5" /> Add
                            </Button>
                          )}
                        </div>
                      </div>
                      <div className={cn(
                        "mt-3 text-[11px] p-2.5 rounded-lg flex items-center gap-2 font-medium",
                        isSFG
                          ? "bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200/50 dark:border-amber-900/30"
                          : "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-900/30"
                      )}>
                        <span className="font-bold uppercase tracking-wider text-[10px] shrink-0">{isSFG ? "Level 1 SFG BOM:" : "Level 2 FG Assembly:"}</span>
                        <span>{isSFG ? "Raw materials & ingredients → Semi-Finished Product" : "Semi-Finished (SFG) + Packaging / Raw Materials → Finished Good"}</span>
                      </div>
                    </CardHeader>
                    <CardContent className="p-5">
                      {bom.lines?.length === 0 ? (
                        <div className="text-center py-8 border border-dashed border-border rounded-xl">
                          <p className="text-xs text-muted-foreground">No components defined for this BOM yet.</p>
                          {canModify && (
                            <Button size="sm" variant="outline" onClick={() => { setTargetBOMForComponent(bom); setBomComponentForm({ raw_material_id: "", quantity: "", unit: "" }); setShowAddComponentModal(true); }} className="mt-3 h-8 text-xs gap-1">
                              <Plus className="h-3 w-3" /> Add First Component
                            </Button>
                          )}
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-border text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                                <th className="pb-2.5">Component</th>
                                <th className="pb-2.5">Classification</th>
                                <th className="pb-2.5 text-right">Quantity</th>
                                <th className="pb-2.5 text-right">UOM</th>
                                {canModify && <th className="pb-2.5 text-right">Action</th>}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                              {bom.lines.map((line) => {
                                const isComponentSFG = isSemiFinishedCat(line.raw_material_category);
                                return (
                                  <tr key={line.id} className="hover:bg-muted/40 transition-colors">
                                    <td className="py-2.5 font-semibold text-slate-900 dark:text-white">{line.raw_material_name}</td>
                                    <td className="py-2.5">
                                      {isComponentSFG ? (
                                        <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-0 text-[10px] font-semibold">Semi-Finished (SFG)</Badge>
                                      ) : (
                                        <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-400 border-0 text-[10px] font-semibold">Raw Material / Pack</Badge>
                                      )}
                                    </td>
                                    <td className="py-2.5 text-right font-mono font-bold text-slate-900 dark:text-white">{line.quantity.toLocaleString(undefined, { maximumFractionDigits: 4 })}</td>
                                    <td className="py-2.5 text-right text-muted-foreground font-mono">{line.unit || line.raw_material_unit || "unit"}</td>
                                    {canModify && (
                                      <td className="py-2.5 text-right">
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-rose-600 rounded-md" title="Remove Component" disabled={removeBOMLineMutation.isPending} onClick={() => removeBOMLineMutation.mutate({ bomId: bom.id, lineId: line.id })}>
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      </td>
                                    )}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </CardContent>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Create BOM Modal */}
        {showCreateBOMModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-lg max-h-[90dvh]">
              <Card variant="glass" className="p-8 border-blue-500/20 shadow-2xl max-h-[90dvh] overflow-y-auto">
                <div className="flex justify-between items-center mb-6">
                  <div className="space-y-1">
                    <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Create Bill of Materials</h3>
                    <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Two-Level BOM: Semi-Finished (SFG) or Finished Good (FG)</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => { setShowCreateBOMModal(false); setSelectedBOMParent(""); }} className="rounded-full h-8 w-8 text-slate-400"><X className="h-4 w-4" /></Button>
                </div>
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-slate-500">Parent Product</Label>
                    <Select value={selectedBOMParent} onValueChange={setSelectedBOMParent}>
                      <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold">
                        <SelectValue placeholder="Select Finished Good or Semi-Finished Product" />
                      </SelectTrigger>
                      <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                        {eligibleBOMParents.map((item: any) => {
                          const cat = item.category || item.erp_classification;
                          const hasBOM = existingBOMParentIds.has(item.id);
                          const isSFG = isSemiFinishedCat(cat);
                          return (
                            <SelectItem key={item.id} value={item.id.toString()} disabled={hasBOM} className="text-xs font-bold text-foreground hover:bg-muted focus:bg-muted">
                              {item.name} {isSFG ? "(Level 1: Semi-Finished SFG)" : "(Level 2: Finished Good FG)"} {hasBOM ? "— [BOM Exists]" : ""}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    <p className="text-[11px] text-muted-foreground mt-1">Raw materials cannot be BOM parents. Only Semi-Finished products and Finished Goods can have a BOM.</p>
                  </div>
                  {selectedBOMParent && (() => {
                    const parent = items.find((i: any) => i.id.toString() === selectedBOMParent);
                    const isSFG = isSemiFinishedCat(parent?.category || parent?.erp_classification);
                    return (
                      <div className={cn("rounded-xl border p-4 space-y-1.5", isSFG ? "border-amber-200/60 bg-amber-50/60 dark:bg-amber-950/20 text-amber-900 dark:text-amber-200" : "border-emerald-200/60 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200")}>
                        <h5 className="text-xs font-bold uppercase tracking-wider">{isSFG ? "Level 1 SFG BOM Selected" : "Level 2 FG BOM Selected"}</h5>
                        <p className="text-[11px]">{isSFG ? `This BOM will define how raw materials and basic ingredients combine to produce '${parent?.name}'.` : `This BOM will define how '${parent?.name}' is produced from Semi-Finished components (SFG) and packaging/raw materials.`}</p>
                      </div>
                    );
                  })()}
                  <div className="pt-4 flex gap-4">
                    <Button variant="ghost" className="flex-1 h-12 rounded-xl font-semibold uppercase text-xs text-slate-500" onClick={() => { setShowCreateBOMModal(false); setSelectedBOMParent(""); }}>Cancel</Button>
                    <Button className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold uppercase text-xs shadow-lg shadow-blue-200" disabled={!selectedBOMParent || createBOMMutation.isPending} onClick={() => createBOMMutation.mutate({ finished_good: Number(selectedBOMParent) })}>
                      {createBOMMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Create BOM
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>
        )}

        {/* Add Component Modal */}
        {showAddComponentModal && targetBOMForComponent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-lg max-h-[90dvh]">
              <Card variant="glass" className="p-8 border-blue-500/20 shadow-2xl max-h-[90dvh] overflow-y-auto">
                <div className="flex justify-between items-center mb-6">
                  <div className="space-y-1">
                    <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">Add BOM Component</h3>
                    <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Target: {targetBOMForComponent.finished_good_name} ({isSemiFinishedCat(targetBOMForComponent.finished_good_category) ? "Level 1 SFG" : "Level 2 FG"})</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => { setShowAddComponentModal(false); setTargetBOMForComponent(null); }} className="rounded-full h-8 w-8 text-slate-400"><X className="h-4 w-4" /></Button>
                </div>
                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-slate-500">Component Item</Label>
                    <Select value={bomComponentForm.raw_material_id} onValueChange={(val) => { const compItem = items.find((i: any) => i.id.toString() === val); setBomComponentForm({ ...bomComponentForm, raw_material_id: val, unit: compItem?.unit || bomComponentForm.unit || "unit" }); }}>
                      <SelectTrigger className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold">
                        <SelectValue placeholder="Select Raw Material, Packaging, or Semi-Finished Component" />
                      </SelectTrigger>
                      <SelectContent className="bg-white dark:bg-card border-border shadow-lg z-[200]">
                        {eligibleBOMComponents.map((item: any) => {
                          const cat = item.category || item.erp_classification;
                          const isSFG = isSemiFinishedCat(cat);
                          const isAlreadyInBOM = targetBOMForComponent.lines?.some((l) => l.raw_material === item.id);
                          return (
                            <SelectItem key={item.id} value={item.id.toString()} className="text-xs font-bold text-foreground hover:bg-muted focus:bg-muted">
                              {item.name} {isSFG ? "(Semi-Finished / SFG)" : "(Raw Material / Packaging)"} {isAlreadyInBOM ? "• [In BOM]" : ""}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-slate-500">Quantity per Unit</Label>
                      <Input type="number" min="0.0001" step="any" placeholder="e.g. 2.5" value={bomComponentForm.quantity} onChange={(e) => setBomComponentForm({ ...bomComponentForm, quantity: e.target.value })} className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-slate-500">Unit of Measure</Label>
                      <Input placeholder="e.g. kg, L, units, pcs" value={bomComponentForm.unit} onChange={(e) => setBomComponentForm({ ...bomComponentForm, unit: e.target.value })} className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-100 dark:border-slate-800 rounded-xl font-bold" />
                    </div>
                  </div>
                  <div className="rounded-xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/60 dark:bg-blue-900/10 px-4 py-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                      {targetBOMForComponent.finished_good_category === "finished_good"
                        ? "FG BOM (Level 2): You can select Semi-Finished Products (SFG) and packaging/raw materials (cans, bottles, caps, labels)."
                        : "SFG BOM (Level 1): Select raw ingredients and components required to produce this semi-finished batch."}
                    </p>
                  </div>
                  <div className="pt-4 flex gap-4">
                    <Button variant="ghost" className="flex-1 h-12 rounded-xl font-semibold uppercase text-xs text-slate-500" onClick={() => { setShowAddComponentModal(false); setTargetBOMForComponent(null); }}>Cancel</Button>
                    <Button className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold uppercase text-xs shadow-lg shadow-blue-200" disabled={!bomComponentForm.raw_material_id || !bomComponentForm.quantity || parseFloat(bomComponentForm.quantity) <= 0 || addBOMLineMutation.isPending} onClick={() => addBOMLineMutation.mutate({ bomId: targetBOMForComponent.id, data: { raw_material_id: Number(bomComponentForm.raw_material_id), quantity: parseFloat(bomComponentForm.quantity), unit: bomComponentForm.unit || "unit" } })}>
                      {addBOMLineMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Add Component
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>
        )}

        {/* Explode BOM Tree Modal */}
        {showExplodeModal && explodeTargetBOM && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-xl max-h-[90dvh]">
              <Card variant="glass" className="p-8 border-blue-500/20 shadow-2xl max-h-[90dvh] overflow-y-auto">
                <div className="flex justify-between items-center mb-6">
                  <div className="space-y-1">
                    <h3 className="text-xl font-semibold uppercase tracking-tight text-slate-900 dark:text-white">BOM Explosion Tree</h3>
                    <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Multi-level decomposition for {explodeTargetBOM.finished_good_name}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => { setShowExplodeModal(false); setExplodeTargetBOM(null); setExplodedTree(null); }} className="rounded-full h-8 w-8 text-slate-400"><X className="h-4 w-4" /></Button>
                </div>
                {isExploding ? (
                  <div className="py-16 text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600 mb-2" />
                    <p className="text-xs text-muted-foreground">Exploding BOM hierarchy...</p>
                  </div>
                ) : explodedTree ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">{explodedTree.item_name || explodeTargetBOM.finished_good_name}</span>
                        <Badge className="bg-blue-500/10 text-blue-600 text-[10px]">Root Product</Badge>
                      </div>
                      {explodedTree.components && explodedTree.components.length > 0 ? (
                        <div className="space-y-2 mt-3">
                          {explodedTree.components.map((c: any, idx: number) => (
                            <div key={idx} className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-border text-xs flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <GitBranch className="h-3.5 w-3.5 text-blue-500" />
                                <span className="font-semibold text-slate-800 dark:text-slate-200">{c.item_name || c.name}</span>
                                <Badge variant="outline" className="text-[9px] px-1 py-0">Level {c.level || 1} • {c.item_category || c.category || "component"}</Badge>
                              </div>
                              <span className="font-mono font-bold text-slate-900 dark:text-white">{c.quantity || c.total_required || c.required_quantity} {c.unit}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground text-center py-4">No sub-components in tree.</p>
                      )}
                    </div>
                    <div className="flex justify-end pt-2">
                      <Button variant="outline" className="h-10 text-xs font-semibold" onClick={() => { setShowExplodeModal(false); setExplodeTargetBOM(null); setExplodedTree(null); }}>Close</Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-8">Unable to load explosion data.</p>
                )}
              </Card>
            </motion.div>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
