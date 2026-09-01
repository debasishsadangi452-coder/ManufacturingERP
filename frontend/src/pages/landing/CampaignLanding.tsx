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
import { useContent, useLocale, localizedPath } from "@/i18n";
import { WhatsAppWidget } from "@/components/landing/WhatsAppWidget";

export type CampaignVariant = 'first-time' | 'legacy';

/** Route path per variant. Copy lives in the i18n content modules. */
export const CAMPAIGN_PATHS: Record<CampaignVariant, string> = {
  'first-time': '/erp-for-first-time-buyers',
  legacy: '/replace-legacy-erp',
};

const CAMPAIGN_IMAGES: Record<CampaignVariant, string> = {
  'first-time': '/images/erpdashboard.png',
  legacy: '/images/erp_operations_dashboard.png',
};

interface CampaignLandingProps {
  variant: CampaignVariant;
}

const CampaignLanding = ({ variant }: CampaignLandingProps) => {
  const content = useContent();
  const { locale } = useLocale();
  const config = content.campaigns[variant];
  const mockupImage = CAMPAIGN_IMAGES[variant];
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
      // Keep the visitor in their current language when moving between pages.
      navigate(localizedPath(view === "home" ? "/" : `/${view}`, locale));
    },
    [navigate, locale]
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
        mockupImage={mockupImage}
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
