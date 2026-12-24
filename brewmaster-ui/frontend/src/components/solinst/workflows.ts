import api from "@/lib/api";

export const solinstGet = async <T,>(path: string, params?: Record<string, string>) =>
  (await api.get<T>(`/api/solinst/${path}`, { params })).data;

export const solinstPost = async <T,>(path: string, body: object = {}) =>
  (await api.post<T>(`/api/solinst/${path}`, body)).data;

export const money = (amount: number | string, currency = "USD") =>
  Number(amount).toLocaleString(undefined, { style: "currency", currency });

export const fieldClass = "w-full rounded-md border bg-background px-3 py-2 text-sm";

export async function openCalibration(id: number) {
  const tab = window.open("", "_blank");
  try {
    const response = await api.get<string>(`/api/solinst/certificates/${id}/`, { responseType: "text" });
    const url = URL.createObjectURL(new Blob([response.data], { type: "text/html" }));
    if (tab) tab.location.href = url;
    else window.location.href = url;
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
