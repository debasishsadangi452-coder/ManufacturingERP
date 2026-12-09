// Track B API: manufacturing execution, QA, fulfilment, traceability, BI, documents.
// Kept apart from api.ts so Track A and Track B can change their modules independently.
import api from "./api";

// --- Manufacturing execution (TB-01 / 02 / 03) --------------------------------
export const getWipBoard = (params?: { include_completed?: "1"; sales_order?: number }) =>
  api.get("/api/production/wip/", { params });
export const getProductionOrder = (id: number) => api.get(`/api/production/production-orders/${id}/`);
export const getOrderOperations = (id: number) => api.get(`/api/production/production-orders/${id}/operations/`);
export const getOrderMaterials = (id: number) => api.get(`/api/production/production-orders/${id}/materials/`);
export const getOrderCosting = (id: number) => api.get(`/api/production/production-orders/${id}/costing/`);
export const getOrderOutputs = (id: number) => api.get(`/api/production/production-orders/${id}/outputs/`);
export const getOrderCapacityCheck = (id: number) => api.get(`/api/production/production-orders/${id}/capacity_check/`);
export const convertRequirement = (data: any) => api.post("/api/production/production-orders/convert/", data);
export const checkConversion = (data: any) => api.post("/api/production/production-orders/conversion_check/", data);
export const startProductionOrder = (id: number) => api.post(`/api/production/production-orders/${id}/start_work/`);
export const reportOutput = (id: number, quantity: number) =>
  api.post(`/api/production/production-orders/${id}/report_output/`, { quantity });
export const closeProductionOrder = (id: number) => api.post(`/api/production/production-orders/${id}/close/`);
// Admin-only: auto-run every remaining operation to full quantity, then report
// output to QA (a material shortage is reported, not treated as a failure).
export const completeAllOperations = (id: number, data?: { report_output?: boolean }) =>
  api.post(`/api/production/production-orders/${id}/complete_all_operations/`, data || {});
export const cancelProductionOrder = (id: number, reason?: string) =>
  api.post(`/api/production/production-orders/${id}/cancel/`, { reason });
export const recordScrap = (id: number, data: any) => api.post(`/api/production/production-orders/${id}/record_scrap/`, data);

export const startOperation = (id: number, data?: any) => api.post(`/api/production/operations/${id}/start/`, data || {});
export const reportOperation = (id: number, data: any) => api.post(`/api/production/operations/${id}/report/`, data);
// One-click finish of a step; on the last step it also reports the work order's
// output (finished good -> QA, sub-product -> inventory).
export const completeOperation = (id: number) => api.post(`/api/production/operations/${id}/complete/`, {});
export const pauseOperation = (id: number) => api.post(`/api/production/operations/${id}/pause/`);
export const resumeOperation = (id: number) => api.post(`/api/production/operations/${id}/resume/`);
export const failOperation = (id: number, notes?: string) => api.post(`/api/production/operations/${id}/fail/`, { notes });
export const updateOperation = (id: number, data: any) => api.patch(`/api/production/operations/${id}/`, data);

// --- Resources & capacity (TB-07 / 08) ------------------------------------------
export const getResources = () => api.get("/api/production/resources/");
export const createResource = (data: any) => api.post("/api/production/resources/", data);
export const updateResource = (id: number, data: any) => api.patch(`/api/production/resources/${id}/`, data);
export const deleteResource = (id: number) => api.delete(`/api/production/resources/${id}/`);
export const getCapacityPlan = (days = 7) => api.get("/api/production/capacity/", { params: { days } });
export const getRoutingSteps = (recipe: number) => api.get("/api/production/routing-steps/", { params: { recipe } });
export const createRoutingStep = (data: any) => api.post("/api/production/routing-steps/", data);
export const deleteRoutingStep = (id: number) => api.delete(`/api/production/routing-steps/${id}/`);
export const getScrapRecords = () => api.get("/api/production/scrap/");
export const scheduleOrder = (id: number, data?: { start?: string; dry_run?: boolean }) =>
  api.post(`/api/production/production-orders/${id}/schedule/`, data || {});
export const scheduleUnscheduled = () => api.post("/api/production/production-orders/schedule_unscheduled/");
export const raiseRequisition = (productionOrder: number) =>
  api.post("/api/procurement/requisitions/create_from_production_order/", { production_order: productionOrder });
export const startSubProduct = (orderId: number, item: number, quantity?: number) =>
  api.post(`/api/production/production-orders/${orderId}/start_sub_product/`, { item, quantity });
export const scheduleAll = (dryRun: boolean) => api.post("/api/production/schedule/", { dry_run: dryRun });
export const getManufacturingSettings = () => api.get("/api/production/settings/");
export const updateManufacturingSettings = (data: any) => api.patch("/api/production/settings/", data);

// --- Quality (TB-04 / 18) --------------------------------------------------------
export const decideQualityCheck = (id: number, data: any) => api.post(`/api/quality/quality-checks/${id}/decide/`, data);
export const sendToRework = (id: number, quantity?: number) =>
  api.post(`/api/quality/quality-checks/${id}/send_to_rework/`, quantity ? { quantity } : {});
export const getQaLots = () => api.get("/api/quality/quality-checks/lots/");
export const releaseQuarantine = (data: { lot: number; accepted_quantity: number; rejected_quantity: number }) =>
  api.post("/api/quality/quality-checks/release_quarantine/", data);
export const scrapLot = (lot: number, reason?: string) => api.post("/api/quality/quality-checks/scrap_lot/", { lot, reason });

// --- Fulfilment (TB-05 / 06 / 10 / 11) ------------------------------------------
export const getFgInventory = () => api.get("/api/fulfillment/fg-inventory/");
export const getOrderFulfilment = (orderId: number) => api.get(`/api/fulfillment/orders/${orderId}/`);
export const allocateOrder = (orderId: number, lines?: any[]) =>
  api.post(`/api/fulfillment/orders/${orderId}/allocate/`, lines ? { lines } : {});
export const releaseAllocation = (id: number) => api.post(`/api/fulfillment/allocations/${id}/release/`);
export const getDispatches = (params?: any) => api.get("/api/fulfillment/dispatches/", { params });
export const createDispatch = (data: { sales_order: number; lines?: any[]; warehouse?: number }) =>
  api.post("/api/fulfillment/dispatches/", data);
export const dispatchStep = (id: number, step: string, data?: any) =>
  api.post(`/api/fulfillment/dispatches/${id}/${step}/`, data || {});

// --- Insights (TB-15 / 16 / 17 / 20) --------------------------------------------
export const traceChain = (type: string, value: string) =>
  api.get("/api/insights/traceability/", { params: { type, value } });
export const getExecutiveDashboard = (params?: { start?: string; end?: string }) =>
  api.get("/api/insights/executive/", { params });
export const getKpiDefinitions = (dashboard?: string) =>
  api.get("/api/insights/kpi-definitions/", { params: dashboard ? { dashboard } : undefined });
export const getAccountingMapping = () => api.get("/api/insights/accounting-mapping/");

// --- Documents (TB-12 / 13) ------------------------------------------------------
export type DocumentType =
  | "customer_order_confirmation" | "production_plan" | "production_order" | "traveler" | "pick_list" | "material_requisition"
  | "purchase_order" | "goods_receipt" | "dispatch_pick_list"
  | "qa_inspection" | "qa_certificate" | "delivery_note" | "dispatch_note"
  | "invoice" | "stock_transfer"
  | "quotation" | "summary_invoice" | "vendor_bill" | "pro_forma_invoice" | "sales_quotation" | "packing_note";

/** Fetch a printable document with the user's token and open it in a new tab. */
export async function openDocument(type: DocumentType, id: number) {
  const win = window.open("", "_blank");
  try {
    const res = await api.get(`/api/documents/${type}/${id}/`, { responseType: "text" });
    const url = URL.createObjectURL(new Blob([res.data], { type: "text/html" }));
    if (win) win.location.href = url;
    else window.location.href = url;
  } catch (e) {
    win?.close();
    throw e;
  }
}

export function apiError(err: any, fallback = "Something went wrong.") {
  const data = err?.response?.data;
  if (!data) return fallback;
  if (typeof data === "string") return data.slice(0, 300);
  return data.error || data.detail || Object.values(data).flat().join(" ") || fallback;
}

/** Download a document as a standalone HTML file (open it later, or print / save as PDF). */
export async function downloadDocument(type: DocumentType, id: number, filename: string) {
  const res = await api.get(`/api/documents/${type}/${id}/`, { responseType: "text" });
  const url = URL.createObjectURL(new Blob([res.data], { type: "text/html" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
