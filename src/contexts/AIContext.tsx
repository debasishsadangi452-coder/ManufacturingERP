import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { toast } from "sonner";
import { sendAIChat } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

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

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  actions?: { label: string; action: string; data?: Record<string, unknown> }[];
}

export interface AIInsight {
  id: string;
  title: string;
  prediction: string;
  impact: "critical" | "high" | "medium" | "low";
  confidence: number;
}

interface AIContextType {
  notifications: AINotification[];
  autoOrders: AutoOrder[];
  insights: AIInsight[];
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
  fetchInsights: () => Promise<void>;
  // Chatbot properties
  chatMessages: ChatMessage[];
  isChatOpen: boolean;
  isProcessing: boolean;
  toggleChat: () => void;
  sendChatMessage: (message: string) => void;
  executeChatAction: (action: string, data?: Record<string, unknown>) => void;
  clearChat: () => void;
}

const AIContext = createContext<AIContextType | undefined>(undefined);

// Mock inventory data for AI monitoring
const inventoryItems = [
  { id: "1", name: "Premium Wheat Flour", currentStock: 5000, minStock: 2000, vendor: "GrainMasters Inc.", unitCost: 2.50 },
  { id: "2", name: "Kansui (Alkaline Water)", currentStock: 800, minStock: 1000, vendor: "GrainMasters Inc.", unitCost: 5.50 },
  { id: "3", name: "Plastic Packaging Film", currentStock: 2500, minStock: 10000, vendor: "PolyPack Solutions", unitCost: 0.12 },
  { id: "4", name: "Cardboard Outer Boxes", currentStock: 15000, minStock: 5000, vendor: "PolyPack Solutions", unitCost: 0.08 },
  { id: "5", name: "Seasoning Oil Extract", currentStock: 300, minStock: 500, vendor: "FlavorMasters Ltd.", unitCost: 25.00 },
  { id: "6", name: "Flavor Enhancer (MSG)", currentStock: 800, minStock: 400, vendor: "SpiceFlow Ltd.", unitCost: 3.00 },
  { id: "7", name: "Instant Ramen (Chicken)", currentStock: 120, minStock: 100, vendor: "Distribution Center", unitCost: 45.00 },
  { id: "8", name: "Wheat Fizzs (Raw)", currentStock: 1500, minStock: 1000, vendor: "FizzLine Alpha", unitCost: 1.20 },
];

export function AIProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AINotification[]>([
    {
      id: "n1",
      type: "critical",
      title: "Critical Stock Alert",
      message: "Plastic Packaging Film stock at 25% - below safety threshold. AI recommends immediate reorder.",
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      read: false,
      itemId: "3",
      itemName: "Plastic Packaging Film",
    },
    {
      id: "n2",
      type: "warning",
      title: "Low Stock Warning",
      message: "Kansui (Alkaline Water) approaching minimum stock level. Current: 800L, Minimum: 1000L",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
      read: false,
      itemId: "2",
      itemName: "Kansui (Alkaline Water)",
    },
    {
      id: "n3",
      type: "auto-order",
      title: "Auto-Order Placed",
      message: "AI automatically ordered 15,000 rolls of Plastic Packaging Film from PolyPack Solutions.",
      timestamp: new Date(Date.now() - 1000 * 60 * 45),
      read: false,
      orderId: "AO-001",
      itemName: "Plastic Packaging Film",
      quantity: 15000,
    },
    {
      id: "n4",
      type: "info",
      title: "Demand Forecast Update",
      message: "AI predicts 15% increase in Instant Ramen demand next week based on regional trends.",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5),
      read: true,
    },
    {
      id: "n5",
      type: "success",
      title: "Production Optimized",
      message: "AI rescheduled Line 4 Drying Stage to optimize energy consumption during peak production.",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8),
      read: true,
    },
  ]);

  const [autoOrders, setAutoOrders] = useState<AutoOrder[]>([
    {
      id: "AO-001",
      itemId: "3",
      itemName: "Plastic Packaging Film",
      quantity: 15000,
      vendor: "PolyPack Solutions",
      estimatedCost: 1800,
      status: "pending",
      createdAt: new Date(Date.now() - 1000 * 60 * 45),
      triggeredBy: "ai",
      reason: "Stock below 25% threshold - Critical level detected",
    },
    {
      id: "AO-002",
      itemId: "2",
      itemName: "Kansui (Alkaline Water)",
      quantity: 500,
      vendor: "GrainMasters Inc.",
      estimatedCost: 2750,
      status: "confirmed",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
      triggeredBy: "ai",
      reason: "Approaching minimum stock level",
    },
    {
      id: "AO-003",
      itemId: "5",
      itemName: "Seasoning Oil Extract",
      quantity: 50,
      vendor: "FlavorMasters Ltd.",
      estimatedCost: 2250,
      status: "shipped",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
      triggeredBy: "ai",
      reason: "Predictive restock based on production schedule",
    },
  ]);

  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [autoOrderEnabled, setAutoOrderEnabled] = useState(true);
  
  // Chatbot state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "👋 Hello! I'm your AI Assistant for the Fizz Manufacturing ERP system. I can help you with:\n\n• **Inventory monitoring** - Check flour and packaging stock levels\n• **Ordering materials** - Place orders for raw ingredients\n• **Sales insights** - Get ramen demand data and forecasts\n• **Production status** - View manufacturing line information\n\nHow can I assist you today?",
      timestamp: new Date(),
    },
  ]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Simulate AI monitoring and notifications
  useEffect(() => {
    if (!aiEnabled) return;

    const interval = setInterval(() => {
      const lowStockItems = inventoryItems.filter(
        (item) => item.currentStock < item.minStock
      );

      if (lowStockItems.length > 0 && Math.random() > 0.7) {
        const randomItem = lowStockItems[Math.floor(Math.random() * lowStockItems.length)];
        const stockPercent = (randomItem.currentStock / randomItem.minStock) * 100;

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
    }, 30000);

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
    const item = inventoryItems.find((i) => i.id === itemId);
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

  // Chatbot functions
  const toggleChat = useCallback(() => {
    setIsChatOpen((prev) => !prev);
  }, []);

  const processAIResponse = useCallback((userMessage: string): ChatMessage => {
    const lowerMessage = userMessage.toLowerCase();
    
    // Check inventory / stock levels
    if (lowerMessage.includes("stock") || lowerMessage.includes("inventory") || lowerMessage.includes("level")) {
      const lowStockItems = inventoryItems.filter(item => item.currentStock < item.minStock);
      const criticalItems = inventoryItems.filter(item => (item.currentStock / item.minStock) < 0.5);
      
      let response = "📊 **Current Inventory Status:**\n\n";
      
      if (criticalItems.length > 0) {
        response += "🔴 **Critical Items:**\n";
        criticalItems.forEach(item => {
          const percent = Math.round((item.currentStock / item.minStock) * 100);
          response += `• ${item.name}: ${item.currentStock.toLocaleString()} units (${percent}% of minimum)\n`;
        });
        response += "\n";
      }
      
      if (lowStockItems.length > criticalItems.length) {
        response += "🟡 **Low Stock Items:**\n";
        lowStockItems.filter(item => (item.currentStock / item.minStock) >= 0.5).forEach(item => {
          const percent = Math.round((item.currentStock / item.minStock) * 100);
          response += `• ${item.name}: ${item.currentStock.toLocaleString()} units (${percent}% of minimum)\n`;
        });
        response += "\n";
      }
      
      const healthyItems = inventoryItems.filter(item => item.currentStock >= item.minStock);
      response += `🟢 **Healthy Stock:** ${healthyItems.length} items are above minimum levels.\n\n`;
      response += "Would you like me to place orders for any low-stock items?";
      
      return {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: response,
        timestamp: new Date(),
        actions: criticalItems.length > 0 ? [
          { label: "Order Critical Items", action: "order_critical" },
          { label: "View Full Inventory", action: "view_inventory" },
        ] : [
          { label: "View Full Inventory", action: "view_inventory" },
        ],
      };
    }
    
    // Order raw materials
    if (lowerMessage.includes("order") && (lowerMessage.includes("material") || lowerMessage.includes("raw"))) {
      return {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: "📦 **Order Raw Materials**\n\nWhich materials would you like to order?\n\n**Available Items:**\n" +
          inventoryItems.map(item => `• **${item.name}** - Current: ${item.currentStock.toLocaleString()} (Min: ${item.minStock.toLocaleString()})`).join("\n") +
          "\n\nClick on an item below or type the material name:",
        timestamp: new Date(),
        actions: inventoryItems.slice(0, 4).map(item => ({
          label: item.name,
          action: "select_material",
          data: { itemId: item.id, itemName: item.name },
        })),
      };
    }
    
    // Specific material mentioned
    const materialMatch = inventoryItems.find(item => 
      lowerMessage.includes(item.name.toLowerCase())
    );
    
    if (materialMatch) {
      const suggestedQty = materialMatch.minStock * 2;
      return {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: `📦 **Order ${materialMatch.name}**\n\n**Current Stock:** ${materialMatch.currentStock.toLocaleString()} units\n**Minimum Required:** ${materialMatch.minStock.toLocaleString()} units\n**Supplier:** ${materialMatch.vendor}\n**Unit Cost:** $${materialMatch.unitCost.toFixed(2)}\n\n**Suggested Order:** ${suggestedQty.toLocaleString()} units ($${(suggestedQty * materialMatch.unitCost).toLocaleString()})\n\nWould you like to place this order?`,
        timestamp: new Date(),
        actions: [
          { label: `Order ${suggestedQty.toLocaleString()} units`, action: "place_order", data: { itemId: materialMatch.id, itemName: materialMatch.name, quantity: suggestedQty } },
          { label: "Custom Quantity", action: "custom_quantity", data: { itemId: materialMatch.id, itemName: materialMatch.name } },
        ],
      };
    }
    
    // Sales overview
    if (lowerMessage.includes("sales")) {
      return {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: "📈 **Sales Overview - This Month**\n\n**Total Revenue:** $2.4M (+12% vs last month)\n**Orders Completed:** 1,247\n**Average Order Value:** $1,925\n\n**Top Products:**\n• Ramen (Chicken) - $420K\n• Ramen (Miso) - $380K\n• Yakisoba - $290K\n\n**Sales Channels:**\n• Distributors: 65%\n• Direct Retail: 25%\n• Online: 10%\n\nWould you like more details on any metric?",
        timestamp: new Date(),
        actions: [
          { label: "View Sales Dashboard", action: "navigate", data: { path: "/sales" } },
          { label: "Export Report", action: "export_sales" },
        ],
      };
    }
    
    // Employee / Workforce
    if (lowerMessage.includes("employee") || lowerMessage.includes("workforce") || lowerMessage.includes("staff")) {
      return {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: "👥 **Workforce Status**\n\n**Active Employees:** 156\n**On Leave Today:** 8\n**Overtime This Week:** 124 hours\n\n**By Department:**\n• Production: 78 employees\n• Warehouse: 32 employees\n• Quality Control: 18 employees\n• Maintenance: 14 employees\n• Administration: 14 employees\n\n**Pending Requests:**\n• Leave Requests: 5\n• Overtime Approvals: 3\n• Training Certifications: 12",
        timestamp: new Date(),
        actions: [
          { label: "View Workforce", action: "navigate", data: { path: "/workforce" } },
          { label: "Approve Requests", action: "approve_requests" },
        ],
      };
    }
    
    // Production
    if (lowerMessage.includes("production") || lowerMessage.includes("manufacturing")) {
      return {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: "🏭 **Production Status**\n\n**Today's Output:** 45,200 units (92% of target)\n**Active Lines:** 4 of 5\n**OEE Score:** 87.5%\n\n**Current Batches:**\n• Batch #2024-1247: Chicken Ramen - 78% complete\n• Batch #2024-1248: Miso Ramen - 45% complete\n• Batch #2024-1249: Udon Fizzs - 12% complete\n\n**Alerts:**\n⚠️ Line 3 Roller scheduled for maintenance at 2:00 PM",
        timestamp: new Date(),
        actions: [
          { label: "View Production", action: "navigate", data: { path: "/production" } },
          { label: "Schedule Batch", action: "schedule_batch" },
        ],
      };
    }
    
    // Logistics
    if (lowerMessage.includes("logistics") || lowerMessage.includes("delivery") || lowerMessage.includes("shipping")) {
      return {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: "🚚 **Logistics Overview**\n\n**Shipments Today:** 24\n**In Transit:** 18\n**Delivered:** 156 (this week)\n\n**Fleet Status:**\n• Available: 12 vehicles\n• On Route: 8 vehicles\n• Maintenance: 2 vehicles\n\n**Pending Deliveries:**\n• Priority: 5 orders (Bulk Ramen export)\n• Standard: 19 orders (Local distribution)",
        timestamp: new Date(),
        actions: [
          { label: "View Logistics", action: "navigate", data: { path: "/logistics" } },
          { label: "Track Shipment", action: "track_shipment" },
        ],
      };
    }
    
    // Default response
    return {
      id: `msg-${Date.now()}`,
      role: "assistant",
      content: "I understand you're asking about: \"" + userMessage + "\"\n\nI can help you with:\n\n• **Inventory** - Check stock levels and order materials\n• **Sales** - View sales data and forecasts\n• **Workforce** - Employee status and management\n• **Production** - Manufacturing and batch status\n• **Logistics** - Shipping and delivery tracking\n\nWhat would you like to know more about?",
      timestamp: new Date(),
      actions: [
        { label: "Check Stock", action: "check_stock" },
        { label: "View Sales", action: "view_sales" },
        { label: "Workforce Status", action: "workforce_status" },
      ],
    };
  }, []);

  const fetchInsights = useCallback(async () => {
    try {
      const { getAIInsights } = await import("@/lib/api");
      const response = await getAIInsights();
      const insightsData = Array.isArray(response.data) ? response.data : (response.data?.insights || []);
      const newInsights = insightsData.map((insight: any, idx: number) => ({
        id: `insight-${idx}-${Date.now()}`,
        ...insight
      }));
      setInsights(newInsights);
    } catch (error) {
      console.error("Error fetching AI insights:", error);
    }
  }, []);

  useEffect(() => {
    if (aiEnabled && isAuthenticated && !authLoading) {
      fetchInsights();
      const interval = setInterval(fetchInsights, 60000); // Refresh every minute
      return () => clearInterval(interval);
    }
  }, [aiEnabled, isAuthenticated, authLoading, fetchInsights]);

  const sendChatMessage = useCallback(async (message: string) => {
    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: message,
      timestamp: new Date(),
    };
    
    setChatMessages(prev => [...prev, userMessage]);
    setIsProcessing(true);
    
    try {
      // Build history from existing messages to give the AI full context
      const historySnapshot = chatMessages
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .map(m => ({ role: m.role, content: m.content }));

      const response = await sendAIChat(message, historySnapshot);
      const data = response.data;
      
      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: "assistant",
        content: data.response,
        timestamp: new Date(),
        actions: []
      };

      // Detect if this is a confirmation request so we surface quick-reply buttons
      const lowerResponse = data.response.toLowerCase();
      const isConfirmationRequest =
        (lowerResponse.includes("shall i proceed") ||
         lowerResponse.includes("should i proceed") ||
         lowerResponse.includes("would you like me to") ||
         lowerResponse.includes("do you confirm"));

      const backendActions = data.actions || [];
      const confirmationActions = isConfirmationRequest ? [
        { label: "✅ Yes, proceed", action: "confirm_suggested_action" },
        { label: "❌ Cancel", action: "cancel_action" }
      ] : [];

      assistantMessage.actions = [...backendActions, ...confirmationActions];

      setChatMessages(prev => [...prev, assistantMessage]);

      if (data.refresh) {
        toast.success("ERP Data Updated", {
          description: "Nova has updated the system. Refreshing your view...",
          duration: 3000,
        });
        // Briefly delay to let the user see the toast before refreshing
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('erp-data-updated'));
          // If on a list page, we could invalidate queries here, but a reload is most reliable for now
          // window.location.reload(); 
        }, 1500);
      }
    } catch (error: any) {
      console.error('AI Chat Error:', error);
      const errorDetail = error.response?.data?.details || error.message;
      toast.error('AI Assistant Error', { description: errorDetail });
      
      const errorMessage: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: "assistant",
        content: `❌ **Error**: ${errorDetail}`,
        timestamp: new Date(),
      };
      setChatMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
    }
  }, [chatMessages]);

  const executeChatAction = useCallback((action: string, data?: Record<string, unknown>) => {
    switch (action) {
      case "order_critical": {
        const criticalItems = inventoryItems.filter(item => (item.currentStock / item.minStock) < 0.5);
        criticalItems.forEach(item => {
          const orderQty = item.minStock * 2;
          triggerManualOrder(item.id, item.name, orderQty);
        });
        const response: ChatMessage = {
          id: `msg-${Date.now()}`,
          role: "assistant",
          content: `✅ **Orders Placed Successfully!**\n\nI've placed orders for ${criticalItems.length} critical items:\n\n` +
            criticalItems.map(item => `• ${item.name}: ${(item.minStock * 2).toLocaleString()} units`).join("\n") +
            "\n\nYou can track these orders in the Procurement section.",
          timestamp: new Date(),
          actions: [
            { label: "View Orders", action: "navigate", data: { path: "/procurement" } },
          ],
        };
        setChatMessages(prev => [...prev, response]);
        break;
      }
      
      case "place_order": {
        if (data) {
          triggerManualOrder(data.itemId as string, data.itemName as string, data.quantity as number);
          const response: ChatMessage = {
            id: `msg-${Date.now()}`,
            role: "assistant",
            content: `✅ **Order Placed Successfully!**\n\n**Item:** ${data.itemName}\n**Quantity:** ${(data.quantity as number).toLocaleString()} units\n\nThe order has been sent to the supplier. You can track it in the Procurement section.`,
            timestamp: new Date(),
            actions: [
              { label: "View Orders", action: "navigate", data: { path: "/procurement" } },
              { label: "Order More", action: "order_materials" },
            ],
          };
          setChatMessages(prev => [...prev, response]);
        }
        break;
      }
      
      case "navigate": {
        if (data?.path) {
          window.location.href = data.path as string;
        }
        break;
      }
      
      case "check_stock":
        sendChatMessage("Check inventory stock levels");
        break;
        
      case "view_sales":
        sendChatMessage("Show me sales overview");
        break;
        
      case "workforce_status":
        sendChatMessage("Show employee workforce status");
        break;
        
      case "view_inventory":
        window.location.href = "/inventory";
        break;
        
      case "select_material": {
        if (data?.itemName) {
          sendChatMessage(`I want to order ${data.itemName}`);
        }
        break;
      }

      case "select_warehouse":
        if (data?.warehouseName) {
          sendChatMessage(`Select warehouse: ${data.warehouseName} (ID: ${data.warehouseId})`);
        }
        break;
        
      case "confirm_suggested_action": {
        // Here we could also trigger specific ERP APIs if we had more structured data
        // For now, we continue the conversation by telling the AI to proceed
        sendChatMessage("Yes, please proceed with that action.");
        toast.success("Action confirmed");
        break;
      }
      
      case "cancel_action": {
        const cancelResponse: ChatMessage = {
          id: `msg-${Date.now()}`,
          role: "assistant",
          content: "Understood. I have cancelled the proposed action. How else can I help?",
          timestamp: new Date(),
        };
        setChatMessages(prev => [...prev, cancelResponse]);
        toast.info("Action cancelled");
        break;
      }

      case "edit_action_details": {
        sendChatMessage("I want to change some of these details.");
        break;
      }

      case "adjust_stock_flow": {
        if (data?.itemName) {
          sendChatMessage(`I want to adjust the stock for ${data.itemName}`);
        }
        break;
      }

      default:
        toast.info(`Action: ${action}`, { description: "This feature is coming soon!" });
    }
  }, [triggerManualOrder, sendChatMessage]);

  const clearChat = useCallback(() => {
    setChatMessages([]);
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
        insights,
        fetchInsights,
        // Chatbot
        chatMessages,
        isChatOpen,
        isProcessing,
        toggleChat,
        sendChatMessage,
        executeChatAction,
        clearChat,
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
