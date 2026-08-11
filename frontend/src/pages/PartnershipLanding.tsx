import { useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { PartnershipPage } from "@/pages/landing/PartnershipPage";

const PartnershipLanding = () => {
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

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
      <Navbar onOpenContact={openContact} onNavigate={handleNavigate} activeView="partnership" />
      <PartnershipPage onBackToHome={() => navigate("/")} onOpenContact={openContact} />
      <Footer />
    </div>
  );
};

export default PartnershipLanding;
