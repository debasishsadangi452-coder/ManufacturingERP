import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { CrmPage } from "@/pages/landing/CrmPage";

const CrmLanding = () => {
  const navigate = useNavigate();

  const handleNavigate = useCallback(
    (view: "home" | "crm" | "industries" | "partnership") => {
      navigate(view === "home" ? "/" : `/${view}`);
    },
    [navigate]
  );

  const openContact = useCallback(() => {
    navigate("/#contact");
  }, [navigate]);

  return (
    <div className="min-h-screen bg-white font-absans">
      <Navbar onOpenContact={openContact} onNavigate={handleNavigate} activeView="crm" />
      <CrmPage onBackToHome={() => navigate("/")} onOpenContact={openContact} />
      <Footer />
    </div>
  );
};

export default CrmLanding;
