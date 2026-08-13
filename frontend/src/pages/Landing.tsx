import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { IndustryStrip } from "@/components/landing/IndustryStrip";
import { StartingPointsSection } from "@/components/landing/StartingPointsSection";
import { ProblemSection } from "@/components/landing/ProblemSection";
import { WhoItsForSection } from "@/components/landing/WhoItsForSection";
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
import { WhatsAppWidget } from "@/components/landing/WhatsAppWidget";

const Landing = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    if (sectionId === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  const scrollToContact = useCallback(() => {
    scrollToSection("contact");
  }, [scrollToSection]);

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace("#", "");
      setTimeout(() => {
        if (targetId === "home") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          const el = document.getElementById(targetId);
          if (el) {
            el.scrollIntoView({ behavior: "smooth" });
          }
        }
      }, 100);
    }
  }, [location.hash]);

  const handleNavigate = useCallback(
    (view: "home" | "crm" | "industries" | "partnership") => {
      if (view === "home") navigate("/");
      else navigate(`/${view}`);
    },
    [navigate]
  );

  return (
    <div className="min-h-screen bg-white font-absans">
      <Navbar
        onOpenContact={scrollToContact}
        onNavigate={handleNavigate}
        activeView="home"
        onScrollToSection={scrollToSection}
      />

      <HeroSection onContactSales={scrollToContact} />
      <IndustryStrip />
      <StartingPointsSection />
      <ProblemSection />
      <WhoItsForSection />
      <WhyVgtSection />
      <ErpComparisonSection />
      <OneScreenSection />
      <RolloutSection />
      <FeatureTabs onOpenContact={scrollToContact} />
      <AiTeamSection onShowToast={showToast} />
      <CoreModulesSection />
      <IndustryGrid />
      <MicrosoftPartnershipCallout />
      <FaqAccordion />
      <ContactCtaSection onShowToast={showToast} />

      <Footer />

      <Toast message={toast} onClose={() => setToast(null)} />
      <WhatsAppWidget />
    </div>
  );
};

export default Landing;
