import { useEffect, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";

type Factory = { id: number; code: string; name: string };

const storageKey = "active_factory";
const changeEvent = "factory-changed";

function readChoice() {
  return localStorage.getItem(storageKey) ?? "";
}

function subscribe(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(changeEvent, listener);
    window.removeEventListener("storage", listener);
  };
}

export function useFactorySelection() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === "admin";
  const choice = useSyncExternalStore(subscribe, readChoice);
  const sites = useQuery({
    queryKey: ["factory-selector", user?.company_slug],
    queryFn: async () => (await api.get<Factory[]>("/api/solinst/sites/", { headers: { "X-Factory": "" } })).data,
    enabled: isAdmin,
    retry: false,
  });
  const factories = isAdmin ? (sites.data ?? []) : [];
  const factory = factories.find((site) => String(site.id) === choice);

  useEffect(() => {
    if (isAdmin && sites.data && choice && !factory && readChoice() === choice) {
      localStorage.removeItem(storageKey);
      window.dispatchEvent(new Event(changeEvent));
    }
  }, [choice, factory, isAdmin, sites.data]);

  const selectFactory = (value: string) => {
    if (value) localStorage.setItem(storageKey, value);
    else localStorage.removeItem(storageKey);
    window.dispatchEvent(new Event(changeEvent));
    void queryClient.invalidateQueries();
  };

  return { factories, factory, selectFactory, isResolving: isAdmin && !!choice && sites.isPending };
}
