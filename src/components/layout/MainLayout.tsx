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
    <div className="relative flex min-h-screen w-full bg-slate-50 overflow-hidden font-sans">
      <Sidebar />
      
      <div className="relative flex flex-1 flex-col pl-[280px] transition-all duration-300">
        <Header title={title} subtitle={subtitle} />
        
        <motion.main
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex-1 p-6 md:p-8"
        >
          <div className="mx-auto max-w-7xl">
            {children}
          </div>
        </motion.main>
        
        <footer className="px-10 py-6 text-center border-t border-slate-100 bg-white/50">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-300">
            FreshFizz Industrial ERP • Enterprise Division
          </p>
        </footer>
      </div>
    </div>
  );
}
