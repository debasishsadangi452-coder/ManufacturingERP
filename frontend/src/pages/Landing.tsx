import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { IndustryStrip } from "@/components/landing/IndustryStrip";
import { StartingPointsSection } from "@/components/landing/StartingPointsSection";
import { WhyVgtSection } from "@/components/landing/WhyVgtSection";
import { ErpComparisonSection } from "@/components/landing/ErpComparisonSection";
import { OneScreenSection } from "@/components/landing/OneScreenSection";
import { RolloutSection } from "@/components/landing/RolloutSection";
import { FeatureTabs } from "@/components/landing/FeatureTabs";
import { AiTeamSection } from "@/components/landing/AiTeamSection";
import { CoreModulesSection } from "@/components/landing/CoreModulesSection";
import { IndustryGrid } from "@/components/landing/IndustryGrid";
import { MicrosoftPartnershipCallout } from "@/components/landing/MicrosoftPartnershipCallout";
import { FaqAccordion } from "@/components/landing/FaqAccordion";
import { ContactCtaSection } from "@/components/landing/ContactCtaSection";
import { Footer } from "@/components/landing/Footer";
import { Toast } from "@/components/landing/Toast";

const Landing = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  const scrollToContact = useCallback(() => {
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (location.hash === "#contact") {
      setTimeout(() => scrollToContact(), 100);
    }
  }, [location.hash, scrollToContact]);

  const handleNavigate = useCallback(
    (view: "home" | "crm" | "industries" | "partnership") => {
      if (view === "home") navigate("/");
      else navigate(`/${view}`);
    },
    [navigate]
  );

  return (
    <div className="min-h-screen bg-white font-absans">
      <Navbar onOpenContact={scrollToContact} onNavigate={handleNavigate} activeView="home" />

      <HeroSection onOpenTrial={() => navigate("/register-company")} onWatchDemo={scrollToContact} />
      <IndustryStrip />
      <StartingPointsSection />
      <WhyVgtSection />
      <ErpComparisonSection />
      <OneScreenSection />
      <RolloutSection />
      <FeatureTabs onOpenTrial={() => navigate("/register-company")} />
      <AiTeamSection onShowToast={showToast} />
      <CoreModulesSection />
      <IndustryGrid />
      <MicrosoftPartnershipCallout />
      <FaqAccordion />
      <ContactCtaSection onShowToast={showToast} />

      <Footer />

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default Landing;
