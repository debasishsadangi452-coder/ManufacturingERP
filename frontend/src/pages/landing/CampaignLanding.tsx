import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Navbar } from "@/components/landing/Navbar";
import { CampaignHero } from "@/components/landing/CampaignHero";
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

export type CampaignVariant = "first-time" | "legacy";

interface CampaignConfig {
  path: string;
  title: string;
  description: string;
  eyebrow: string;
  headlineTop: string;
  headlineAccent: string;
  subhead: string;
  bullets: string[];
  ctaLabel: string;
  mockupImage: string;
}

/**
 * Copy is intent-matched per ad group so the ad hint, ad creative and landing
 * page all reinforce the same intent. Keep these in sync with the static
 * pre-rendered shells (frontend/erp-for-first-time-buyers.html and
 * frontend/replace-legacy-erp.html) — those are what crawlers read.
 */
export const CAMPAIGNS: Record<CampaignVariant, CampaignConfig> = {
  "first-time": {
    path: "/erp-for-first-time-buyers",
    title: "First ERP System for Manufacturing & Distribution | VGT ERP AI",
    description:
      "Moving off spreadsheets, QuickBooks or paper? VGT ERP AI is a first ERP for manufacturing and distribution — inventory, purchasing, production planning and finance in one AI-powered system, live in weeks.",
    eyebrow: "For teams with no ERP yet",
    headlineTop: "Your first ERP, without",
    headlineAccent: "the two-year project",
    subhead:
      "Still running the business on spreadsheets, QuickBooks or paper? VGT ERP AI brings manufacturing, distribution, inventory, purchasing and production planning into one AI-powered system — and the first module goes live in weeks, not years.",
    bullets: [
      "No ERP required to start",
      "Import from spreadsheets or QuickBooks",
      "First module live in 2–4 weeks",
    ],
    ctaLabel: "Book a 30-minute discovery",
    mockupImage: "/images/erpdashboard.png",
  },
  legacy: {
    path: "/replace-legacy-erp",
    title: "Replace Your Legacy ERP with AI | VGT ERP AI",
    description:
      "Your legacy ERP stores data; VGT ERP AI predicts and acts. Replace it across production planning, inventory, purchasing, supply chain and finance — migrate masters and history without re-typing years of data.",
    eyebrow: "For teams replacing a legacy ERP",
    headlineTop: "Replace the ERP that",
    headlineAccent: "only stores data",
    subhead:
      "A legacy ERP records what already happened. VGT ERP AI predicts, recommends and acts across production planning, inventory, purchasing, supply chain and finance — and imports your masters and history so nobody re-types years of data.",
    bullets: [
      "Migrate masters, BOMs and balances",
      "Connectors for SAP, Dynamics 365, NetSuite",
      "Module-by-module cutover, no big bang",
    ],
    ctaLabel: "Book a migration review",
    mockupImage: "/images/erp_operations_dashboard.png",
  },
};

interface CampaignLandingProps {
  variant: CampaignVariant;
}

const CampaignLanding = ({ variant }: CampaignLandingProps) => {
  const config = CAMPAIGNS[variant];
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

  // Keep title/description correct when the route is reached via client-side
  // navigation rather than a fresh load of the pre-rendered shell.
  useEffect(() => {
    document.title = config.title;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute("content", config.description);
    }
  }, [config.title, config.description]);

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

      <CampaignHero
        eyebrow={config.eyebrow}
        headlineTop={config.headlineTop}
        headlineAccent={config.headlineAccent}
        subhead={config.subhead}
        bullets={config.bullets}
        ctaLabel={config.ctaLabel}
        mockupImage={config.mockupImage}
        onContactSales={scrollToContact}
      />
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

export default CampaignLanding;
