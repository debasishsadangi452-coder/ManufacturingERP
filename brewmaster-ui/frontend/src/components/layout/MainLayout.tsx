import { ReactNode, useEffect, useState } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { FactorySelector } from "./FactorySelector";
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
  const [collapsed, setCollapsed] = useState(false);
  // Only show the loader if loading takes noticeably long — avoids a flash on
  // cached/fast navigations.
  const [showLoader, setShowLoader] = useState(false);
  useEffect(() => {
    if (!isLoading) { setShowLoader(false); return; }
    const t = setTimeout(() => setShowLoader(true), 300);
    return () => clearTimeout(t);
  }, [isLoading]);

  return (
    <div className="flex min-h-screen w-full bg-background">
      <Sidebar collapsed={collapsed} onToggleCollapsed={() => setCollapsed((v) => !v)} />

      <div
        className={cn(
          "flex flex-1 flex-col transition-[padding] duration-200 min-w-0",
          collapsed ? "pl-[68px]" : "pl-[260px]"
        )}
      >
        <Header title={title} subtitle={subtitle} />
        <FactorySelector />

        <main className="relative flex-1 p-7">
          {/* Scoped to the content area so the sidebar stays usable while loading. */}
          <AnimatePresence>
            {showLoader && <LoadingScreen />}
          </AnimatePresence>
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
