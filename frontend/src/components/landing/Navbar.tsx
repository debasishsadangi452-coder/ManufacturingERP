import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, X, ArrowRight, ShieldCheck, LogIn } from 'lucide-react';

interface NavbarProps {
  onOpenContact: () => void;
  onNavigate: (view: 'home' | 'crm' | 'industries' | 'partnership') => void;
  activeView: 'home' | 'crm' | 'industries' | 'partnership';
  onScrollToSection?: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenContact,
  onNavigate,
  activeView,
  onScrollToSection,
}) => {
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSectionClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (onScrollToSection) {
      onScrollToSection(sectionId);
      return;
    }

    if (activeView === 'home') {
      if (sectionId === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  const navLinks = [
    { label: 'Home', sectionId: 'home' },
    { label: 'Modules', sectionId: 'modules' },
    { label: 'AI Workforce', sectionId: 'ai-team' },
    { label: 'Industries', sectionId: 'industries' },
    { label: 'FAQ', sectionId: 'faq' },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 w-full transition-all duration-300 ${
        isScrolled
          ? 'bg-white/90 backdrop-blur-2xl border-b border-[#E0E0E0] py-3 shadow-md'
          : 'bg-white/80 backdrop-blur-xl border-b border-transparent py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between">
        {/* Brand Logo */}
        <button
          onClick={() => handleSectionClick('home')}
          className="flex items-center gap-3 group text-left cursor-pointer shrink-0"
        >
          <img
            src="/images/logo.png"
            alt="VGT ERP AI"
            className="h-9 w-auto object-contain rounded-lg shadow-xs"
          />
          <span className="text-xl font-extrabold tracking-tight text-[#1D1D1F] font-display flex items-center gap-1.5">
            VGT ERP <span className="text-[#0066CC] font-black">AI</span>
          </span>
        </button>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7 xl:gap-8">
          {navLinks.map((link) => (
            <button
              key={link.sectionId}
              onClick={() => handleSectionClick(link.sectionId)}
              className="text-sm xl:text-base font-semibold text-slate-700 hover:text-[#0066CC] transition-colors py-1 cursor-pointer"
            >
              {link.label}
            </button>
          ))}

          {/* Microsoft Partnership Link */}
          <button
            onClick={() => onNavigate('partnership')}
            className={`flex items-center gap-1.5 text-sm xl:text-base font-semibold transition-colors py-1 cursor-pointer ${
              activeView === 'partnership' ? 'text-[#0066CC]' : 'text-slate-700 hover:text-[#0066CC]'
            }`}
          >
            <span>Microsoft Partnership</span>
            <ShieldCheck className="w-4 h-4 text-[#0066CC]" />
          </button>
        </nav>

        {/* Action Buttons */}
        <div className="hidden sm:flex items-center gap-3">
          {/* Sign In button */}
          <button
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-slate-700 hover:text-[#0066CC] hover:bg-slate-100/80 active:scale-[0.98] rounded-full transition-all duration-200 cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-slate-500" />
            <span>Sign In</span>
          </button>

          {/* Contact Sales Primary CTA */}
          <button
            onClick={onOpenContact}
            className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#0066CC] hover:bg-[#0071E3] active:scale-[0.98] rounded-full shadow-md hover:shadow-lg hover:scale-105 transition-all duration-200 cursor-pointer"
          >
            <span>Contact Sales</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </button>
        </div>

        {/* Mobile Menu Toggle Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden p-2 text-[#1D1D1F] hover:bg-[#F5F5F7] rounded-xl cursor-pointer"
          aria-label="Toggle Menu"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[65px] bg-white/95 backdrop-blur-2xl border-b border-[#E0E0E0] p-6 shadow-2xl animate-in fade-in duration-200 max-h-[calc(100vh-65px)] overflow-y-auto">
          <div className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <button
                key={link.sectionId}
                onClick={() => handleSectionClick(link.sectionId)}
                className="px-4 py-3 text-base font-semibold text-[#1D1D1F] hover:text-[#0066CC] hover:bg-[#F5F5F7] rounded-xl text-left transition-colors"
              >
                {link.label}
              </button>
            ))}

            <button
              onClick={() => {
                onNavigate('partnership');
                setMobileMenuOpen(false);
              }}
              className="px-4 py-3 text-base font-semibold text-[#1D1D1F] hover:text-[#0066CC] hover:bg-[#F5F5F7] rounded-xl text-left flex items-center justify-between transition-colors"
            >
              <span>Microsoft Partnership</span>
              <ShieldCheck className="w-4.5 h-4.5 text-[#0066CC]" />
            </button>

            <div className="h-px bg-slate-200 my-2" />

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/login');
              }}
              className="w-full py-3 px-6 rounded-full border border-slate-300 hover:border-slate-400 text-slate-800 font-semibold text-base text-center flex items-center justify-center gap-2 hover:bg-slate-50 transition-all"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In to ERP</span>
            </button>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenContact();
              }}
              className="w-full py-3.5 px-6 rounded-full bg-[#0066CC] hover:bg-[#0071E3] text-white font-semibold text-base text-center flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
            >
              <span>Contact Sales</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
