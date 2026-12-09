import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { IndustriesPage } from "@/pages/landing/IndustriesPage";

const IndustriesLanding = () => {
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
      <Navbar onOpenContact={openContact} onNavigate={handleNavigate} activeView="industries" />
      <IndustriesPage onBackToHome={() => navigate("/")} onOpenContact={openContact} />
      <Footer />
    </div>
  );
};

export default IndustriesLanding;
