import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getSubscriptionStatus } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

export interface Subscription {
  plan: 'starter' | 'standard' | 'professional' | 'premium_ai';
  plan_name: string;
  status: string;
  user_limit: number | null;
  warehouse_limit: number | null;
  production_line_limit: number | null;
  ai_monthly_message_limit: number;
  ai_messages_used: number;
  current_period_start: string | null;
  current_period_end: string | null;
  onboarding_completed: boolean;
}

interface SubscriptionUsage {
  users: number;
  admin_exists: boolean;
}

interface SubscriptionContextType {
  /** null while loading or logged out */
  configured: boolean | null;
  subscription: Subscription | null;
  usage: SubscriptionUsage | null;
  isLoading: boolean;
  /** true when the admin still has to run the plan-selection wizard */
  needsOnboarding: boolean;
  refresh: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

const DEMO_SUBSCRIPTION: Subscription = {
  plan: 'premium_ai',
  plan_name: 'Premium AI',
  status: 'active',
  user_limit: null,
  warehouse_limit: null,
  production_line_limit: null,
  ai_monthly_message_limit: 2000,
  ai_messages_used: 0,
  current_period_start: null,
  current_period_end: null,
  onboarding_completed: true,
};

export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [usage, setUsage] = useState<SubscriptionUsage | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    // Mark loading at the start so route guards wait for the fresh result
    // instead of acting on stale/initial state (e.g. right after registration
    // or login, before the first authenticated fetch resolves).
    setIsLoading(true);
    if (localStorage.getItem('access_token') === 'demo_token') {
      setSubscription(DEMO_SUBSCRIPTION);
      setConfigured(true);
      setIsLoading(false);
      return;
    }
    try {
      const { data } = await getSubscriptionStatus();
      setConfigured(data.configured);
      setSubscription(data.subscription);
      setUsage(data.usage);
    } catch (error) {
      console.error('Failed to fetch subscription status:', error);
      // Fail open so a transient error doesn't lock users out of the app.
      setConfigured(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      // Guard against acting on stale state while the fresh fetch is in flight.
      setIsLoading(true);
      refresh();
    } else {
      setConfigured(null);
      setSubscription(null);
      setUsage(null);
      setIsLoading(false);
    }
  }, [isAuthenticated, refresh]);

  const needsOnboarding =
    configured === false || (configured === true && subscription !== null && !subscription.onboarding_completed);

  return (
    <SubscriptionContext.Provider
      value={{ configured, subscription, usage, isLoading, needsOnboarding, refresh }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = () => {
  const context = useContext(SubscriptionContext);
  if (context === undefined) {
    throw new Error('useSubscription must be used within a SubscriptionProvider');
  }
  return context;
};
