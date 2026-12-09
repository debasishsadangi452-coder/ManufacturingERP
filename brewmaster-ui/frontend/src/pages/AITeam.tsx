import { motion } from "framer-motion";
import {
  Factory,
  ShoppingCart,
  Wallet,
  Wrench,
  CalendarClock,
  BadgeCheck,
  TrendingUp,
  Users,
  Sparkles,
  MessageSquare,
  LucideIcon,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAI } from "@/contexts/AIContext";
import { useQuery } from "@tanstack/react-query";
import { getFinanceDashboard } from "@/lib/api";
import { cn } from "@/lib/utils";

const iconMap: Record<string, LucideIcon> = {
  Factory,
  ShoppingCart,
  Wallet,
  Wrench,
  CalendarClock,
  BadgeCheck,
  TrendingUp,
  Users,
};

// Tailwind can't build dynamic class names, so map each agent color explicitly
const colorMap: Record<string, { icon: string; accent: string }> = {
  violet: { icon: "bg-violet-500/10 text-violet-500", accent: "border-l-violet-500" },
  amber: { icon: "bg-amber-500/10 text-amber-500", accent: "border-l-amber-500" },
  emerald: { icon: "bg-emerald-500/10 text-emerald-500", accent: "border-l-emerald-500" },
  red: { icon: "bg-red-500/10 text-red-500", accent: "border-l-red-500" },
  blue: { icon: "bg-blue-500/10 text-blue-500", accent: "border-l-blue-500" },
  cyan: { icon: "bg-cyan-500/10 text-cyan-500", accent: "border-l-cyan-500" },
  orange: { icon: "bg-orange-500/10 text-orange-500", accent: "border-l-orange-500" },
  pink: { icon: "bg-pink-500/10 text-pink-500", accent: "border-l-pink-500" },
};

export default function AITeam() {
  const { agents, selectAgent, sendChatMessage } = useAI();
  const { data: finSummary } = useQuery({
    queryKey: ["finance-dashboard"],
    queryFn: async () => (await getFinanceDashboard()).data,
  });

  const askAgent = (slug: string, question?: string) => {
    selectAgent(slug);
    if (question) {
      // Give the agent-switch message a beat to land before the question
      setTimeout(() => sendChatMessage(question), 300);
    }
  };

  return (
    <MainLayout
      title="Your AI Team"
      subtitle="Eight AI specialists working across every department — ask them anything"
    >
      {agents.length === 0 ? (
        <Card className="p-12 text-center">
          <Sparkles className="h-10 w-10 text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading your AI team…</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {agents.map((agent, idx) => {
            const Icon = iconMap[agent.icon] || Sparkles;
            const colors = colorMap[agent.color] || colorMap.violet;
            return (
              <motion.div
                key={agent.slug}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className={cn("p-5 h-full flex flex-col border-l-[3px]", colors.accent)}>
                  <div className="flex items-start gap-3">
                    <div className={cn("h-11 w-11 shrink-0 rounded-lg flex items-center justify-center", colors.icon)}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-foreground">{agent.name}</h3>
                      <p className="text-sm text-muted-foreground mt-0.5">{agent.outcome}</p>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground mt-3 flex-1">{agent.description}</p>

                  {agent.slug === "sales" && finSummary?.total_revenue != null && (
                    <div className="mt-3 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Revenue realized</span>
                      <span className="text-sm font-semibold text-emerald-500">
                        {Number(finSummary.total_revenue).toLocaleString()}
                      </span>
                    </div>
                  )}

                  <div className="mt-4 space-y-1.5">
                    {agent.sample_questions.slice(0, 2).map((q) => (
                      <button
                        key={q}
                        onClick={() => askAgent(agent.slug, q)}
                        className="w-full text-left text-xs px-3 py-2 rounded-lg bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                      >
                        “{q}”
                      </button>
                    ))}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4 w-full"
                    onClick={() => askAgent(agent.slug)}
                  >
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Chat with {agent.name}
                  </Button>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </MainLayout>
  );
}
