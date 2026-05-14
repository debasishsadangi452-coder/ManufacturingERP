import { useEffect, useRef } from 'react';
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

export function useLiveSync() {
  const queryClient = useQueryClient();
  const lastChangeId = useRef(0);
  const lastNotifId  = useRef(0);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) return;

    let active = true;

    const poll = async () => {
      if (!active) return;
      try {
        const { data } = await api.get('/api/core/changes/', {
          params: { since: lastChangeId.current, nonce: lastNotifId.current },
        });

        if (!active) return;

        for (const evt of data.changes ?? []) {
          if (evt.change_id > lastChangeId.current) lastChangeId.current = evt.change_id;
          const keys = MODEL_TO_QUERIES[evt.model] ?? [];
          keys.forEach(key => queryClient.invalidateQueries({ queryKey: [key] }));
        }

        for (const n of data.notifications ?? []) {
          if (n.id > lastNotifId.current) lastNotifId.current = n.id;
        }
      } catch {
        // silent — network hiccup, next poll will retry
      }
    };

    poll(); // immediate first poll
    const interval = setInterval(poll, POLL_INTERVAL);
    return () => { active = false; clearInterval(interval); };
  }, [queryClient]);
}
