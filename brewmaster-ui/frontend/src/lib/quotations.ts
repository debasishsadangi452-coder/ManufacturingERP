import api from "./api";
import { openDocument } from "./trackB";

export type QuotationStatus = "draft" | "sent" | "accepted" | "rejected" | "converted";

export const getQuotations = () => api.get("/api/sales/quotations/");
export const saveQuotation = (data: any, id?: number) =>
  id ? api.put(`/api/sales/quotations/${id}/`, data) : api.post("/api/sales/quotations/", data);
export const deleteQuotation = (id: number) => api.delete(`/api/sales/quotations/${id}/`);
export const setQuotationStatus = (id: number, status: QuotationStatus) =>
  api.post(`/api/sales/quotations/${id}/set_status/`, { status });
/** `prices` maps quotation line id -> new unit price; omit it to keep the quoted prices. */
export const convertQuotation = (id: number, prices?: Record<number, string>) =>
  api.post(`/api/sales/quotations/${id}/convert/`, prices ? { prices } : {});
export const printQuotation = (id: number) => openDocument("quotation", id);
