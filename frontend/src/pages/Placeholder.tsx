import { motion } from "framer-motion";
import { Construction } from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface PlaceholderProps {
  title: string;
  subtitle: string;
}

export default function Placeholder({ title, subtitle }: PlaceholderProps) {
  return (
    <MainLayout title={title} subtitle={subtitle}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-center min-h-[60vh]"
      >
        <Card variant="glass" className="p-12 text-center max-w-md">
          <div className="mx-auto mb-6 rounded-2xl bg-primary/10 p-4 w-fit">
            <Construction className="h-12 w-12 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Coming Soon</h2>
          <p className="text-muted-foreground mb-6">
            This module is under development. We're working hard to bring you the best experience.
          </p>
          <Button variant="premium">
            Get Notified
          </Button>
        </Card>
      </motion.div>
    </MainLayout>
  );
}
