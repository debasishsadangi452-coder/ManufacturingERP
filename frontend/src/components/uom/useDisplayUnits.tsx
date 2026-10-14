import { useCallback, useState } from "react";
import { DIMENSION_LABEL, convertUnits, type Unit } from "@/lib/erpExtras";
import { useUnits } from "./UnitSelect";

type Prefs = Record<string, number | null>;

const read = (key: string): Prefs => {
  try { return JSON.parse(localStorage.getItem(key) || "{}"); } catch { return {}; }
};

/**
 * Per-department display units. Stock is always held in each item's own unit;
 * this only changes how quantities are *shown* (e.g. Inventory in pounds while
 * Procurement buys in kilograms). The numbers stay equivalent.
 */
export function useDisplayUnits(department: string) {
  const storageKey = `erp.displayUnits.${department}`;
  const { data: units = [] } = useUnits();
  const [prefs, setPrefs] = useState<Prefs>(() => read(storageKey));

  const setPref = useCallback((dimension: string, unitId: number | null) => {
    setPrefs((prev) => {
      const next = { ...prev, [dimension]: unitId };
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* private mode: keep in memory */ }
      return next;
    });
  }, [storageKey]);

  /** `qty` of an item (held in its base unit) expressed in the department's chosen unit. */
  const show = useCallback((item: { id?: number; base_unit?: number | null; unit?: string }, qty: number) => {
    const base = units.find((u) => u.id === item.base_unit);
    // A unit chosen for this one item wins over the department-wide choice.
    const wantedId = (item.id !== undefined ? prefs[`item:${item.id}`] : null) ?? (base ? prefs[base.dimension] : null);
    const wanted = base ? units.find((u) => u.id === wantedId) : undefined;
    const converted = base && wanted ? convertUnits(qty, base, wanted) : null;
    if (converted === null || !wanted) return { qty, code: base?.code || item.unit || "", converted: false };
    return { qty: converted, code: wanted.code, converted: true };
  }, [units, prefs]);

  return { units, prefs, setPref, show };
}

export const fmtQty = (n: number) =>
  Number(n).toLocaleString(undefined, { maximumFractionDigits: Math.abs(n) >= 100 ? 2 : 4 });

/** "View quantities in" picker, one per dimension. */
export function DisplayUnitBar({ units, prefs, setPref }: {
  units: Unit[]; prefs: Prefs; setPref: (dimension: string, unitId: number | null) => void;
}) {
  const dims = (["mass", "volume", "count"] as const).filter((d) => units.some((u) => u.dimension === d));
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-muted/30 px-4 py-2 text-xs">
      <span className="font-medium text-muted-foreground">View quantities in</span>
      {dims.map((d) => (
        <label key={d} className="flex items-center gap-1.5">
          <span className="text-muted-foreground">{DIMENSION_LABEL[d]}</span>
          <select className="h-7 rounded-md border border-border bg-background px-1.5 text-xs" value={prefs[d] ?? ""}
            onChange={(e) => setPref(d, e.target.value ? Number(e.target.value) : null)} aria-label={`${DIMENSION_LABEL[d]} display unit`}>
            <option value="">As stocked</option>
            {units.filter((u) => u.dimension === d).map((u) => <option key={u.id} value={u.id}>{u.code}</option>)}
          </select>
        </label>
      ))}
    </div>
  );
}
