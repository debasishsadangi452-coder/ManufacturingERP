import { motion } from "framer-motion";
import { Loader2, Sparkles, Activity } from "lucide-react";

interface LoadingScreenProps {
  message?: string;
}

export function LoadingScreen({ message = "Synchronizing Neural Link..." }: LoadingScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background/60 backdrop-blur-md"
    >
      <div className="relative flex flex-col items-center">
        {/* Outer Glow */}
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute h-32 w-32 rounded-full bg-blue-500/20 blur-3xl"
        />

        {/* Logo/Icon Container */}
        <div className="relative h-20 w-20 flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0"
          >
            <div className="h-2 w-2 rounded-full bg-blue-600 absolute top-0 left-1/2 -translate-x-1/2" />
          </motion.div>
          
          <motion.div
            animate={{ 
              scale: [0.9, 1.1, 0.9],
              rotate: [0, 10, -10, 0]
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="h-16 w-16 rounded-2xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-blue-900/30 flex items-center justify-center shadow-2xl shadow-blue-500/20"
          >
            <Activity className="h-8 w-8 text-blue-600" />
          </motion.div>

          <motion.div
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute -top-2 -right-2"
          >
            <Sparkles className="h-5 w-5 text-amber-500" />
          </motion.div>
        </div>

        {/* Text */}
        <div className="mt-8 text-center space-y-2">
          <motion.h3 
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="text-sm font-bold uppercase tracking-[0.3em] text-slate-900 dark:text-white"
          >
            {message}
          </motion.h3>
          <div className="flex items-center justify-center gap-1">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                animate={{ 
                  scale: [1, 1.5, 1],
                  opacity: [0.3, 1, 0.3] 
                }}
                transition={{ 
                  duration: 1, 
                  repeat: Infinity, 
                  delay: i * 0.2 
                }}
                className="h-1 w-1 rounded-full bg-blue-600"
              />
            ))}
          </div>
        </div>

        {/* Bottom Metadata */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2">
           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest opacity-50 whitespace-nowrap">
             ClearWave Systems &nbsp;·&nbsp; Enterprise Resource Matrix
           </p>
        </div>
      </div>
    </motion.div>
  );
}
