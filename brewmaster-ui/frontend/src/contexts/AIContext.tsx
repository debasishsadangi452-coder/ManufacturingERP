import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { toast } from "sonner";
import { sendAIChat, getAIInsights, getNotifications, getAIAgents, quickProcure } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";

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
  imageUrl?: string;
  form?: { kind: string; item: string; unit?: string; quantity: number };
}

export interface AIInsight {
  id: string;
  title: string;
  prediction: string;
  impact: "critical" | "high" | "medium" | "low";
  confidence: number;
}

export interface AIAgent {
  slug: string;
  name: string;
  outcome: string;
  description: string;
  icon: string;
  color: string;
  sample_questions: string[];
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
  sendChatMessage: (message: string, imageBase64?: string) => void;
  executeChatAction: (action: string, data?: Record<string, unknown>) => void;
  clearChat: () => void;
  submitVendorPriceForm: (payload: { vendor_name: string; item: string; unit_price: number; quantity: number; lead_time_days?: number }) => Promise<void>;
  // AI Team (named agents)
  agents: AIAgent[];
  activeAgent: AIAgent | null;
  selectAgent: (slug: string, opts?: { openChat?: boolean; announce?: boolean }) => void;
}

const AIContext = createContext<AIContextType | undefined>(undefined);

export function AIProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AINotification[]>([]);
  const [autoOrders, setAutoOrders] = useState<AutoOrder[]>([]);
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { subscription, isLoading: subscriptionLoading } = useSubscription();
  // AI insights/agents are a Premium AI feature; the backend 403s these
  // endpoints for any other plan, so don't even fire the request until we
  // know for certain the account is entitled to them.
  const hasAIAccess = subscription?.plan === "premium_ai";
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
      content: "👋 Hello! I'm your AI Plant Manager. I can see every department — production, inventory, sales, finance, machines and people. Ask me anything, or pick a specialist from the AI Team. How can I help?",
      timestamp: new Date(),
    },
  ]);

  // AI Team state
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [activeAgentSlug, setActiveAgentSlug] = useState<string>("plant-manager");
  const activeAgent = agents.find((a) => a.slug === activeAgentSlug) || null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Reset all conversation state whenever the signed-in user changes, so one
  // user's chat history is never shown to the next user on this browser.
  useEffect(() => {
    setChatMessages([
      {
        id: "welcome",
        role: "assistant",
        content: "👋 Hello! I'm your AI Plant Manager. I can see every department — production, inventory, sales, finance, machines and people. Ask me anything, or pick a specialist from the AI Team. How can I help?",
        timestamp: new Date(),
      },
    ]);
    setNotifications([]);
    setAutoOrders([]);
    setInsights([]);
    setIsChatOpen(false);
    setActiveAgentSlug("plant-manager");
  }, [user?.username]);

  // Fetch notifications from backend
  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated || authLoading || !user?.role) return;
    try {
      const response = await getNotifications(user.role);
      const data = response.data.map((n: any) => ({
        id: n.id.toString(),
        type: n.type || "info",
        title: n.title,
        message: n.message,
        timestamp: new Date(n.created_at),
        read: n.is_read,
      }));
      setNotifications(data);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  }, [isAuthenticated, authLoading, user?.role]);

  const fetchInsights = useCallback(async () => {
    if (!isAuthenticated || authLoading || subscriptionLoading || !hasAIAccess) return;
    try {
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
  }, [isAuthenticated, authLoading, subscriptionLoading, hasAIAccess]);

  // Load the AI Team roster once authenticated on a Premium AI plan
  useEffect(() => {
    if (!isAuthenticated || authLoading || subscriptionLoading || !hasAIAccess) return;
    getAIAgents()
      .then((res) => setAgents(res.data?.agents || []))
      .catch((err) => console.error("Error fetching AI agents:", err));
  }, [isAuthenticated, authLoading, subscriptionLoading, hasAIAccess]);

  useEffect(() => {
    if (aiEnabled && isAuthenticated && !authLoading) {
      fetchInsights();
      fetchNotifications();
      const interval = setInterval(() => {
        fetchInsights();
        fetchNotifications();
      }, 600000); // Refresh every 10 minutes (insights are also cached server-side)
      return () => clearInterval(interval);
    }
  }, [aiEnabled, isAuthenticated, authLoading, fetchInsights, fetchNotifications]);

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
    // In a real app, we'd call the API here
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
    toast.success("Order request sent to backend", {
      description: `Requesting ${quantity} units of ${itemName}`,
    });
    // Implementation would go to Procurement API
  }, []);

  const confirmAutoOrder = useCallback((orderId: string) => {
    setAutoOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: "confirmed" } : o))
    );
    toast.success("Order Confirmed");
  }, []);

  const cancelAutoOrder = useCallback((orderId: string) => {
    setAutoOrders((prev) => prev.filter((o) => o.id !== orderId));
    toast.info("Order Cancelled");
  }, []);

  const toggleChat = useCallback(() => {
    setIsChatOpen((prev) => !prev);
  }, []);

  const sendChatMessage = useCallback(async (message: string, imageBase64?: string) => {
    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: message,
      timestamp: new Date(),
      imageUrl: imageBase64,
    };

    setChatMessages(prev => [...prev, userMessage]);
    setIsProcessing(true);

    try {
      const historySnapshot = chatMessages
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .map(m => ({ role: m.role, content: m.content }));

      const response = await sendAIChat(message, historySnapshot, imageBase64, activeAgentSlug);
      const data = response.data;
      
      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: "assistant",
        content: data.response,
        timestamp: new Date(),
        actions: data.actions || [],
        form: data.form || undefined,
      };

      setChatMessages(prev => [...prev, assistantMessage]);

      if (data.refresh) {
        toast.success("System Data Updated", {
          description: "Refreshing view...",
          duration: 3000,
        });
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('erp-data-updated'));
        }, 1500);
      }
    } catch (error: any) {
      console.error('AI Chat Error:', error);
      const errorDetail = error.response?.data?.details || error.message;
      toast.error('AI Assistant Error', { description: errorDetail });
      
      const errorMessage: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: "assistant",
        content: `❌ **Error**: ${errorDetail}. Please check your connection to the local backend.`,
        timestamp: new Date(),
      };
      setChatMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
    }
  }, [chatMessages, activeAgentSlug]);

  const selectAgent = useCallback((slug: string, opts?: { openChat?: boolean; announce?: boolean }) => {
    setActiveAgentSlug(slug);
    const agent = agents.find((a) => a.slug === slug);
    if (agent && opts?.announce !== false) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `agent-switch-${Date.now()}`,
          role: "assistant",
          content: `🤝 You're now talking to **${agent.name}**.\n${agent.outcome}.\n\nTry asking: "${agent.sample_questions[0]}"`,
          timestamp: new Date(),
        },
      ]);
    }
    if (opts?.openChat !== false) {
      setIsChatOpen(true);
    }
  }, [agents]);

  const executeChatAction = useCallback((action: string, data?: Record<string, unknown>) => {
    switch (action) {
      case "navigate": {
        if (data?.path) {
          window.location.href = data.path as string;
        }
        break;
      }
      case "send_command":
        // A rule-based next step: the button types the command.
        if (data?.command) sendChatMessage(String(data.command));
        break;
      case "confirm_suggested_action":
        sendChatMessage("Yes, please proceed with that action.");
        break;
      case "cancel_action":
        sendChatMessage("No, cancel that action.");
        break;
      case "edit_action_details":
        toast.info("Please type the changes or missing details into the chat input below.");
        break;
      case "select_warehouse":
        sendChatMessage(`Use the warehouse: ${data?.warehouseName}`);
        break;
      case "adjust_stock_flow":
        sendChatMessage(`Adjust stock for item: ${data?.itemName}`);
        break;
      case "check_stock":
        sendChatMessage("Check current inventory status.");
        break;
      default:
        // For any dynamically generated action label that we want to just pass as text to the AI
        if (action && !action.includes("_")) {
            sendChatMessage(`I select: ${action}`);
        } else {
            toast.info(`Action: ${action}`, { description: "Please type your request in the chat." });
        }
    }
  }, [sendChatMessage]);

  const clearChat = useCallback(() => {
    setChatMessages([]);
  }, []);

  // Submit the inline "add vendor & coupon price" form (deterministic, no LLM):
  // saves the price and places the order, then appends the PO template.
  const submitVendorPriceForm = useCallback(async (
    payload: { vendor_name: string; item: string; unit_price: number; quantity: number; lead_time_days?: number }
  ) => {
    setIsProcessing(true);
    try {
      const res = await quickProcure(payload);
      setChatMessages(prev => [...prev, {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: res.data.response,
        timestamp: new Date(),
      }]);
    } catch (e: any) {
      toast.error("Could not place order", { description: e?.response?.data?.error || "Please try again." });
    } finally {
      setIsProcessing(false);
    }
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
        chatMessages,
        isChatOpen,
        isProcessing,
        toggleChat,
        sendChatMessage,
        executeChatAction,
        clearChat,
        submitVendorPriceForm,
        agents,
        activeAgent,
        selectAgent,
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
