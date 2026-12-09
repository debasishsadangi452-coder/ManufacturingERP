// Split deliveries, order discounts/tax, summary invoices, document register,
// units of measure, production cost and split receiving.
import api from "./api";

// --- Sales: discounts, split delivery / production, summary invoices ------------
export type DiscountType = { id: number; name: string; default_percent: string; is_active: boolean };
export type OrderDiscountInput = { discount_type?: number | null; label: string; percent: number };

export const getDiscountTypes = () => api.get<DiscountType[]>("/api/sales/discount-types/");
export const createDiscountType = (data: { name: string; default_percent?: number }) =>
  api.post<DiscountType>("/api/sales/discount-types/", data);

export type SplitDeliveryPayload = {
  lines: { order_item_id: number; quantity: number }[];
  invoice: "split" | "later";
  complete?: boolean;
  shipment_mode?: string;
  carrier?: string;
  expected_delivery?: string;
  delivery_notes?: string;
};
export const splitDelivery = (orderId: number, data: SplitDeliveryPayload) =>
  api.post(`/api/sales/sales-orders/${orderId}/split_delivery/`, data);
export const splitProductionPlan = (
  orderId: number,
  data: { item_id: number; parts: { quantity: number; target_date?: string }[] },
) => api.post(`/api/sales/sales-orders/${orderId}/split_production_plan/`, data);

export const getSummaryInvoices = () => api.get("/api/sales/summary-invoices/");
export const createSummaryInvoice = (invoice_ids: number[], notes = "") =>
  api.post("/api/sales/summary-invoices/", { invoice_ids, notes });
export const deleteSummaryInvoice = (id: number) => api.delete(`/api/sales/summary-invoices/${id}/`);

// --- Documents --------------------------------------------------------------------
export type DocTable = {
  title: string;
  columns: { label: string; num: boolean }[];
  rows: { value: string | number | null; num: boolean }[][];
};
export type DocData = {
  company: string; title: string; number: string; status: string | null; subtitle: string | null;
  meta: [string, string | number | null][];
  tables: DocTable[];
  totals: [string, string][];
  notes: string[];
  signatures: string[];
  references: string;
};
export type RegisterEntry = {
  type: string; label: string; id: number; number: string; date: string | null; party: string; status: string;
};
export type RegisterSection = { section: string; documents: RegisterEntry[] };

export const getDocumentRegister = () => api.get<RegisterSection[]>("/api/documents/register/");
export const getDocumentData = (type: string, id: number) =>
  api.get<DocData>(`/api/documents/${type}/${id}/`, { params: { format: "json" } });

// --- Units of measure --------------------------------------------------------------
export type Unit = { id: number; code: string; name: string; dimension: "mass" | "volume" | "count"; to_base_factor: string; is_base: boolean };

export const DIMENSION_LABEL: Record<string, string> = { mass: "Weight", volume: "Liquid / volume", count: "Count" };

export const getUnitList = () => api.get<Unit[]>("/api/inventory/units/");

/** Convert between two units of one dimension; null when they are not compatible. */
export function convertUnits(qty: number, from?: Unit | null, to?: Unit | null): number | null {
  if (!from || !to) return null;
  if (from.id === to.id) return qty;
  if (from.dimension !== to.dimension) return null;
  return (qty * Number(from.to_base_factor)) / Number(to.to_base_factor);
}

// --- Production cost -----------------------------------------------------------------
export type LineCostRow = {
  line_id: number | null; line_name: string; orders: number; units: number;
  raw_material_cost: number; machinery_cost: number; labour_cost: number; overhead_cost: number;
  total_cost: number; unit_cost: number;
  rates: { machinery_cost_per_unit: number; labour_cost_per_unit: number; overhead_cost_per_unit: number } | null;
};
export type LineCostSummary = { lines: LineCostRow[]; totals: Omit<LineCostRow, "line_id" | "line_name" | "rates"> };

export const getLineCostSummary = () => api.get<LineCostSummary>("/api/production/lines/cost_summary/");
export const updateLineCostRates = (id: number, data: Record<string, number>) =>
  api.patch(`/api/production/lines/${id}/`, data);
export const getCostTrend = (months = 6) =>
  api.get<{ month: string; sales: number; production_cost: number }[]>("/api/production/cost-trend/", { params: { months } });

export const addExtraCost = (orderId: number, data: { name: string; basis: string; amount: number; operation?: number | null }) =>
  api.post(`/api/production/production-orders/${orderId}/add_extra_cost/`, data);
export const removeExtraCost = (orderId: number, id: number) =>
  api.post(`/api/production/production-orders/${orderId}/remove_extra_cost/`, { id });

// --- Procurement: receive part of an order ----------------------------------------------
export const receiveGoods = (data: { purchase_order: number; warehouse: number; lines?: { po_item: number; quantity: number }[] }) =>
  api.post("/api/procurement/goods-receipts/", data);

export const setPriceListUnit = (itemId: number, unit: number) => api.post(`/api/sales/price-list/${itemId}/set_unit/`, { unit });
