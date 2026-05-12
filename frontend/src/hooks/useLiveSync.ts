import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BASE_URL } from '../lib/api';

// Maps backend model names to React Query cache keys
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

export function useLiveSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) return;

    const controller = new AbortController();
    let retryTimeout: ReturnType<typeof setTimeout>;

    async function connect() {
      try {
        const res = await fetch(`${BASE_URL}/api/core/stream/`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });

        if (!res.ok || !res.body) return;

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          // SSE blocks are separated by double newline
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() ?? '';

          for (const block of blocks) {
            if (!block.trim()) continue;
            let eventType = 'message';
            let dataStr = '';

            for (const line of block.split('\n')) {
              if (line.startsWith('event: ')) eventType = line.slice(7).trim();
              if (line.startsWith('data: '))  dataStr  = line.slice(6).trim();
            }

            if (eventType === 'change' && dataStr) {
              try {
                const evt = JSON.parse(dataStr) as { model: string; id: number; action: string };
                const keys = MODEL_TO_QUERIES[evt.model] ?? [];
                keys.forEach(key => queryClient.invalidateQueries({ queryKey: [key] }));
              } catch { /* ignore parse errors */ }
            }
          }
        }
      } catch (err: unknown) {
        if ((err as { name?: string }).name === 'AbortError') return;
        // Reconnect after 5 s on any other error
        retryTimeout = setTimeout(connect, 5000);
      }
    }

    connect();

    return () => {
      controller.abort();
      clearTimeout(retryTimeout);
    };
  }, [queryClient]);
}
