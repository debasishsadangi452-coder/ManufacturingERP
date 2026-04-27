import { ReactNode } from "react";
import { motion } from "framer-motion";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";

interface MainLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

export function MainLayout({ children, title, subtitle }: MainLayoutProps) {
  return (
    <div className="relative flex min-h-screen w-full bg-[#f8fafc] dark:bg-slate-950 overflow-hidden font-sans transition-colors duration-300">
      <Sidebar />
      
      <div className="relative flex flex-1 flex-col pl-[280px] transition-all duration-300">
        <Header title={title} subtitle={subtitle} />
        
        <motion.main
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="flex-1 p-8"
        >
          <div className="mx-auto max-w-[1400px]">
            {children}
          </div>
        </motion.main>
        
        <footer className="px-10 py-8 text-center border-t border-blue-50 dark:border-blue-900/20 bg-white/40 dark:bg-slate-950/40 transition-colors">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-slate-300 dark:text-slate-600">
            FreshFizz Industrial ERP • <span className="text-blue-600/40 dark:text-blue-400/40">v2.0.4-Stable</span>
          </p>
        </footer>
      </div>
    </div>
  );
}
