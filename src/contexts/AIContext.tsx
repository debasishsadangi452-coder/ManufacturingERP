import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { toast } from "sonner";

export interface AINotification {
  id: string;
  type: "warning" | "critical" | "info" | "success" | "auto-order";
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  actionTaken?: boolean;
  itemId?: string;
  itemName?: string;
  orderId?: string;
  quantity?: number;
}

export interface AutoOrder {
  id: string;
  itemId: string;
  itemName: string;
  quantity: number;
  vendor: string;
  estimatedCost: number;
  status: "pending" | "confirmed" | "shipped" | "delivered";
  createdAt: Date;
  triggeredBy: "ai" | "manual";
  reason: string;
}

interface AIContextType {
  notifications: AINotification[];
  autoOrders: AutoOrder[];
  unreadCount: number;
  aiEnabled: boolean;
  autoOrderEnabled: boolean;
  toggleAI: () => void;
  toggleAutoOrder: () => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotification: (id: string) => void;
  triggerManualOrder: (itemId: string, itemName: string, quantity: number) => void;
  confirmAutoOrder: (orderId: string) => void;
  cancelAutoOrder: (orderId: string) => void;
}

const AIContext = createContext<AIContextType | undefined>(undefined);

// Mock inventory data for AI monitoring
const monitoredItems = [
  { id: "2", name: "Citric Acid", currentStock: 800, minStock: 1000, vendor: "ChemSupply Co.", unitCost: 5.50 },
  { id: "3", name: "PET Bottles 500ml", currentStock: 2500, minStock: 10000, vendor: "PackagingPro Inc.", unitCost: 0.12 },
  { id: "7", name: "Natural Flavoring Extract", currentStock: 120, minStock: 100, vendor: "FlavorMasters Ltd.", unitCost: 45.00 },
];

export function AIProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AINotification[]>([
    {
      id: "n1",
      type: "critical",
      title: "Critical Stock Alert",
      message: "PET Bottles 500ml stock at 25% - below safety threshold. AI recommends immediate reorder.",
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      read: false,
      itemId: "3",
      itemName: "PET Bottles 500ml",
    },
    {
      id: "n2",
      type: "warning",
      title: "Low Stock Warning",
      message: "Citric Acid approaching minimum stock level. Current: 800kg, Minimum: 1000kg",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
      read: false,
      itemId: "2",
      itemName: "Citric Acid",
    },
    {
      id: "n3",
      type: "auto-order",
      title: "Auto-Order Placed",
      message: "AI automatically ordered 15,000 units of PET Bottles 500ml from PackagingPro Inc.",
      timestamp: new Date(Date.now() - 1000 * 60 * 45),
      read: false,
      orderId: "AO-001",
      itemName: "PET Bottles 500ml",
      quantity: 15000,
    },
    {
      id: "n4",
      type: "info",
      title: "Demand Forecast Update",
      message: "AI predicts 15% increase in Orange Juice demand next week based on weather patterns.",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5),
      read: true,
    },
    {
      id: "n5",
      type: "success",
      title: "Maintenance Optimized",
      message: "AI rescheduled preventive maintenance for Line 3 to minimize production impact.",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8),
      read: true,
    },
  ]);

  const [autoOrders, setAutoOrders] = useState<AutoOrder[]>([
    {
      id: "AO-001",
      itemId: "3",
      itemName: "PET Bottles 500ml",
      quantity: 15000,
      vendor: "PackagingPro Inc.",
      estimatedCost: 1800,
      status: "pending",
      createdAt: new Date(Date.now() - 1000 * 60 * 45),
      triggeredBy: "ai",
      reason: "Stock below 25% threshold - Critical level detected",
    },
    {
      id: "AO-002",
      itemId: "2",
      itemName: "Citric Acid",
      quantity: 500,
      vendor: "ChemSupply Co.",
      estimatedCost: 2750,
      status: "confirmed",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
      triggeredBy: "ai",
      reason: "Approaching minimum stock level",
    },
    {
      id: "AO-003",
      itemId: "7",
      itemName: "Natural Flavoring Extract",
      quantity: 50,
      vendor: "FlavorMasters Ltd.",
      estimatedCost: 2250,
      status: "shipped",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
      triggeredBy: "ai",
      reason: "Predictive restock based on production schedule",
    },
  ]);

  const [aiEnabled, setAiEnabled] = useState(true);
  const [autoOrderEnabled, setAutoOrderEnabled] = useState(true);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Simulate AI monitoring and notifications
  useEffect(() => {
    if (!aiEnabled) return;

    const interval = setInterval(() => {
      const randomItem = monitoredItems[Math.floor(Math.random() * monitoredItems.length)];
      const stockPercent = (randomItem.currentStock / randomItem.minStock) * 100;

      if (stockPercent < 100 && Math.random() > 0.7) {
        const newNotification: AINotification = {
          id: `n-${Date.now()}`,
          type: stockPercent < 50 ? "critical" : "warning",
          title: stockPercent < 50 ? "Critical Stock Alert" : "Stock Declining",
          message: `AI detected ${randomItem.name} stock declining. Current level: ${randomItem.currentStock}`,
          timestamp: new Date(),
          read: false,
          itemId: randomItem.id,
          itemName: randomItem.name,
        };

        setNotifications((prev) => [newNotification, ...prev]);
        
        toast.warning(newNotification.title, {
          description: newNotification.message,
          duration: 5000,
        });

        // Auto-order if enabled and stock is critical
        if (autoOrderEnabled && stockPercent < 50) {
          const orderQuantity = randomItem.minStock * 2;
          const newOrder: AutoOrder = {
            id: `AO-${Date.now()}`,
            itemId: randomItem.id,
            itemName: randomItem.name,
            quantity: orderQuantity,
            vendor: randomItem.vendor,
            estimatedCost: orderQuantity * randomItem.unitCost,
            status: "pending",
            createdAt: new Date(),
            triggeredBy: "ai",
            reason: `Automatic reorder - Stock below 50% threshold`,
          };

          setAutoOrders((prev) => [newOrder, ...prev]);
          
          const orderNotification: AINotification = {
            id: `n-order-${Date.now()}`,
            type: "auto-order",
            title: "Auto-Order Placed",
            message: `AI automatically ordered ${orderQuantity} units of ${randomItem.name}`,
            timestamp: new Date(),
            read: false,
            orderId: newOrder.id,
            itemName: randomItem.name,
            quantity: orderQuantity,
          };

          setNotifications((prev) => [orderNotification, ...prev]);
          
          toast.success("AI Auto-Order", {
            description: `Ordered ${orderQuantity} units of ${randomItem.name}`,
            duration: 5000,
          });
        }
      }
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [aiEnabled, autoOrderEnabled]);

  const toggleAI = useCallback(() => {
    setAiEnabled((prev) => {
      const newState = !prev;
      toast.info(newState ? "AI Monitoring Enabled" : "AI Monitoring Disabled");
      return newState;
    });
  }, []);

  const toggleAutoOrder = useCallback(() => {
    setAutoOrderEnabled((prev) => {
      const newState = !prev;
      toast.info(newState ? "Auto-Ordering Enabled" : "Auto-Ordering Disabled");
      return newState;
    });
  }, []);

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const triggerManualOrder = useCallback((itemId: string, itemName: string, quantity: number) => {
    const item = monitoredItems.find((i) => i.id === itemId);
    if (!item) return;

    const newOrder: AutoOrder = {
      id: `MO-${Date.now()}`,
      itemId,
      itemName,
      quantity,
      vendor: item.vendor,
      estimatedCost: quantity * item.unitCost,
      status: "pending",
      createdAt: new Date(),
      triggeredBy: "manual",
      reason: "Manual order placed by user",
    };

    setAutoOrders((prev) => [newOrder, ...prev]);
    toast.success("Order Placed", {
      description: `Ordered ${quantity} units of ${itemName}`,
    });
  }, []);

  const confirmAutoOrder = useCallback((orderId: string) => {
    setAutoOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: "confirmed" } : o))
    );
    toast.success("Order Confirmed", {
      description: `Order ${orderId} has been confirmed`,
    });
  }, []);

  const cancelAutoOrder = useCallback((orderId: string) => {
    setAutoOrders((prev) => prev.filter((o) => o.id !== orderId));
    toast.info("Order Cancelled", {
      description: `Order ${orderId} has been cancelled`,
    });
  }, []);

  return (
    <AIContext.Provider
      value={{
        notifications,
        autoOrders,
        unreadCount,
        aiEnabled,
        autoOrderEnabled,
        toggleAI,
        toggleAutoOrder,
        markAsRead,
        markAllAsRead,
        clearNotification,
        triggerManualOrder,
        confirmAutoOrder,
        cancelAutoOrder,
      }}
    >
      {children}
    </AIContext.Provider>
  );
}

export function useAI() {
  const context = useContext(AIContext);
  if (context === undefined) {
    throw new Error("useAI must be used within an AIProvider");
  }
  return context;
}
