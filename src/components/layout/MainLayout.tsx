import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";

interface MainLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

export function MainLayout({ children, title, subtitle }: MainLayoutProps) {
  return (
    <div className="flex min-h-screen w-full bg-background">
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
            FreshFizz Beverage ERP &nbsp;·&nbsp; v4.0
          </p>
        </footer>
      </div>
    </div>
  );
}
