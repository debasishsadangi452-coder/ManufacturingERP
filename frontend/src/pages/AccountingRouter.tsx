import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import Accounting from "./Accounting";
import IndianAccounting from "./IndianAccounting";
import { getAccountingMode } from "@/lib/api";

/** Renders the accounting UI matching the system chosen at onboarding.
 *  Companies that never chose (or fail to load) keep the existing system. */
export default function AccountingRouter() {
  const [mode, setMode] = useState<"standard" | "indian" | null>(null);

  useEffect(() => {
    getAccountingMode()
      .then((r) => setMode(r.data?.mode === "indian" ? "indian" : "standard"))
      .catch(() => setMode("standard"));
  }, []);

  if (mode === null) {
    return <div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }
  return mode === "indian" ? <IndianAccounting /> : <Accounting />;
}
