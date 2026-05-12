import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { useLiveSync } from "@/hooks/useLiveSync";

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
  return (
    <div className="flex min-h-screen w-full bg-background">
      <AnimatePresence>
        {isLoading && <LoadingScreen />}
      </AnimatePresence>
      <Sidebar />

      <div className="flex flex-1 flex-col pl-[260px] transition-[padding] duration-200 min-w-0">
        <Header title={title} subtitle={subtitle} />

        <main className="flex-1 p-7">
          <div className="mx-auto max-w-[1440px]">
            {children}
          </div>
        </main>

        <footer className="px-7 py-3.5 border-t border-border">
          <p className="text-sm text-muted-foreground">
            ClearWave Beverage ERP &nbsp;·&nbsp; v4.0
          </p>
        </footer>
      </div>
    </div>
  );
}
