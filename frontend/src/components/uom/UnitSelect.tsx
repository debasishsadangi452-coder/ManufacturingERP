import { useQuery } from "@tanstack/react-query";
import { DIMENSION_LABEL, getUnitList, type Unit } from "@/lib/erpExtras";

export function useUnits() {
  return useQuery({ queryKey: ["uom-list"], queryFn: async () => (await getUnitList()).data, staleTime: 5 * 60 * 1000 });
}

/** Dimension (weight / liquid / count) of an item, from its stock unit. */
export function useItemDimension(item?: { base_unit?: number | null } | null): Unit["dimension"] | undefined {
  const { data: units = [] } = useUnits();
  return units.find((u) => u.id === item?.base_unit)?.dimension;
}

/**
 * Unit picker grouped by dimension. Pass `dimension` to offer only units that
 * convert to each other (weight with weight, liquid with liquid, counts with counts).
 */
export function UnitSelect({ value, onChange, dimension, className, disabled, id, ariaLabel }: {
  value: number | null | undefined;
  onChange: (unit: Unit) => void;
  dimension?: Unit["dimension"];
  className?: string;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
}) {
  const { data: units = [] } = useUnits();
  const shown = dimension ? units.filter((u) => u.dimension === dimension) : units;
  const groups = Array.from(new Set(shown.map((u) => u.dimension)));

  return (
    <select
      id={id}
      aria-label={ariaLabel || "Unit of measure"}
      disabled={disabled}
      className={className || "h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground"}
      value={value ?? ""}
      onChange={(e) => { const unit = units.find((u) => u.id === Number(e.target.value)); if (unit) onChange(unit); }}
    >
      {value == null && <option value="" disabled>Unit…</option>}
      {groups.map((g) => (
        <optgroup key={g} label={DIMENSION_LABEL[g] || g}>
          {shown.filter((u) => u.dimension === g).map((u) => <option key={u.id} value={u.id}>{u.code} · {u.name}</option>)}
        </optgroup>
      ))}
    </select>
  );
}
