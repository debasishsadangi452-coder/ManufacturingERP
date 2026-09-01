import { ReactNode, useState } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { useLiveSync } from "@/hooks/useLiveSync";
import { cn } from "@/lib/utils";

import { LoadingScreen } from "../ui/loading-screen";
import { AnimatePresence } from "framer-motion";

interface MainLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  isLoading?: boolean;
}

export function MainLayout({ children, title, subtitle, isLoading }: MainLayoutProps) {
  useLiveSync();
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="flex min-h-screen w-full bg-background">
      <AnimatePresence>
        {isLoading && <LoadingScreen />}
      </AnimatePresence>
      <Sidebar collapsed={collapsed} onToggleCollapsed={() => setCollapsed((v) => !v)} />

      <div
        className={cn(
          "flex flex-1 flex-col transition-[padding] duration-200 min-w-0",
          collapsed ? "pl-[68px]" : "pl-[260px]"
        )}
      >
        <Header title={title} subtitle={subtitle} />

        <main className="flex-1 p-7">
          <div className="mx-auto max-w-[1440px]">
            {children}
          </div>
        </main>

        <footer className="px-7 py-3.5 border-t border-border">
          <p className="text-sm text-muted-foreground">
            VGT ERP AI &nbsp;·&nbsp; v4.0
          </p>
        </footer>
      </div>
    </div>
  );
}
