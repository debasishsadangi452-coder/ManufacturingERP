import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

const MODEL_TO_QUERIES: Record<string, string[]> = {
  InventoryRequest: ['inventory-requests'],
  Stock:            ['stock'],
  Item:             ['items'],
  PurchaseOrder:    ['purchase-orders'],
  GoodsReceipt:     ['goods-receipts', 'purchase-orders'],
  ProductionOrder:  ['production-orders'],
  QualityCheck:     ['quality-checks'],
  SalesOrder:       ['sales-orders'],
  ExpenseRequest:   ['expense-requests'],
  MaintenanceTask:  ['maintenance-tasks'],
  Equipment:        ['equipment'],
};

const POLL_INTERVAL = 10_000; // 10 seconds

// Mounted once at the app root (see App.tsx), never per page: a per-page mount
// resets on every sidebar click, replays old events and invalidates (cancels +
// restarts) the new page's initial fetches. Cursors stay at module scope so a
// remount (e.g. StrictMode, re-login) still doesn't replay history.
let lastChangeId = -1; // -1 = no cursor yet; server replies with a baseline
let lastNotifId = 0;

export function useLiveSync(enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled || !localStorage.getItem('access_token')) {
      // Logged out: forget cursors so the next session starts from a fresh baseline.
      lastChangeId = -1;
      lastNotifId = 0;
      return;
    }

    let active = true;

    const poll = async () => {
      if (!active) return;
      try {
        const { data } = await api.get('/api/core/changes/', {
          params: { since: lastChangeId, nonce: lastNotifId },
        });

        if (!active) return;

        // Baseline response (first poll): just record the high-water marks.
        if (data.latest_change_id !== undefined) {
          lastChangeId = Math.max(lastChangeId, data.latest_change_id);
          lastNotifId = Math.max(lastNotifId, data.latest_notif_id ?? 0);
          return;
        }

        const keys = new Set<string>();
        for (const evt of data.changes ?? []) {
          if (evt.change_id > lastChangeId) lastChangeId = evt.change_id;
          (MODEL_TO_QUERIES[evt.model] ?? []).forEach(k => keys.add(k));
        }
        keys.forEach(key => queryClient.invalidateQueries({ queryKey: [key] }));

        for (const n of data.notifications ?? []) {
          if (n.id > lastNotifId) lastNotifId = n.id;
        }
      } catch {
        // silent — network hiccup, next poll will retry
      }
    };

    // Already have a cursor from a previous page: no need to poll immediately.
    if (lastChangeId < 0) poll();
    const interval = setInterval(poll, POLL_INTERVAL);
    return () => { active = false; clearInterval(interval); };
  }, [queryClient, enabled]);
}
