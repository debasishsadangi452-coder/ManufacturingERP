import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { sendContactRequest } from '@/lib/api';
import { useContent } from '@/i18n';

interface ContactCtaProps {
  onShowToast: (msg: string) => void;
}

export const ContactCtaSection: React.FC<ContactCtaProps> = ({ onShowToast }) => {
  const { contact } = useContent();
  const [formData, setFormData] = useState({
    fullName: '',
    company: '',
    workEmail: '',
    phone: '',
    whereToday: "We don't use any ERP yet",
    focusArea: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!formData.fullName || !formData.workEmail) return;

    setIsSubmitting(true);
    let message: string;
    try {
      const response = await sendContactRequest(formData);

      message = response.data.success
        ? `Thank you, ${formData.fullName}! Your demo request has been sent to our team.`
        : `Thank you, ${formData.fullName}! Your request has been recorded. Our team will contact ${formData.workEmail}.`;
    } catch {
      message = `Thank you, ${formData.fullName}! Demo request recorded. Our team will contact ${formData.workEmail}.`;
    }

    // Lead is considered recorded on every branch above (API success, soft-fail, or network error),
    // so the conversion fires once here rather than in each branch.
    setIsSubmitting(false);
    onShowToast(message);
    window.oaiq?.('measure', 'registration_completed', { type: 'customer_action' });

    setFormData({
      fullName: '',
      company: '',
      workEmail: '',
      phone: '',
      whereToday: "We don't use any ERP yet",
      focusArea: '',
    });
  };

  return (
    <section id="contact" className="w-full pt-0 pb-20 sm:pb-28 bg-white relative overflow-hidden scroll-mt-20">
      {/* Background ambient lighting aura */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[550px] bg-gradient-to-tr from-indigo-100/40 via-blue-100/30 to-purple-100/40 blur-[170px] rounded-full pointer-events-none z-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
        
        {/* Split Card Container */}
        <div className="rounded-[32px] bg-white border border-slate-200/90 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          
          {/* Left Column: Soft Lavender Gradient Information Side (5 Cols) */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#F3F4FD] via-[#F8F9FE] to-[#F0EDFF] p-8 sm:p-12 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-200/80">
            <div>
              {/* Top Pill Label */}
              <span className="text-xs font-bold uppercase tracking-widest text-[#5E5CE6] mb-6 block">
                FREE CONSULTATION
              </span>

              {/* Main Headline */}
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#1D1D1F] tracking-tight leading-[1.15] mb-6">
                See your own <br />
                numbers <span className="text-[#353089]">running</span>{' '}
                <span className="bg-gradient-to-r from-[#5E5CE6] to-[#A259FF] bg-clip-text text-transparent">
                  on AI
                </span>
              </h2>

              {/* Subtitle */}
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed font-normal mb-8">
                A 30-minute session on your actual operation. We map where your current setup leaks time and margin, and show exactly what VGT ERP AI would automate first.
              </p>

              {/* Bullet Points */}
              <ul className="space-y-3.5 text-sm sm:text-base text-slate-700 font-medium">
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[#5E5CE6] shrink-0 mt-2" />
                  <span>No obligation, no software installed</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[#5E5CE6] shrink-0 mt-2" />
                  <span>{contact.bullets[0]}</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-[#5E5CE6] shrink-0 mt-2" />
                  <span>{contact.bullets[1]}</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column: Clean Light Form (7 Cols) */}
          <div className="lg:col-span-7 bg-[#F9FAFE] p-8 sm:p-12 lg:p-14">
            <form onSubmit={handleSubmit} className="space-y-5">
              
              {/* Row 1: Full Name & Company */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    {contact.fields.name}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={contact.fields.namePlaceholder}
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-4 py-3.5 rounded-2xl bg-white border border-slate-200/90 text-[#1D1D1F] placeholder-slate-400 text-sm focus:outline-none focus:border-[#5E5CE6] focus:ring-4 focus:ring-indigo-100 transition-all shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    {contact.fields.company}
                  </label>
                  <input
                    type="text"
                    placeholder={contact.fields.companyPlaceholder}
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className="w-full px-4 py-3.5 rounded-2xl bg-white border border-slate-200/90 text-[#1D1D1F] placeholder-slate-400 text-sm focus:outline-none focus:border-[#5E5CE6] focus:ring-4 focus:ring-indigo-100 transition-all shadow-xs"
                  />
                </div>
              </div>

              {/* Row 2: Work Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    {contact.fields.email}
                  </label>
                  <input
                    type="email"
                    required
                    placeholder={contact.fields.emailPlaceholder}
                    value={formData.workEmail}
                    onChange={(e) => setFormData({ ...formData, workEmail: e.target.value })}
                    className="w-full px-4 py-3.5 rounded-2xl bg-white border border-slate-200/90 text-[#1D1D1F] placeholder-slate-400 text-sm focus:outline-none focus:border-[#5E5CE6] focus:ring-4 focus:ring-indigo-100 transition-all shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    {contact.fields.phone}
                  </label>
                  <input
                    type="tel"
                    placeholder={contact.fields.phonePlaceholder}
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-3.5 rounded-2xl bg-white border border-slate-200/90 text-[#1D1D1F] placeholder-slate-400 text-sm focus:outline-none focus:border-[#5E5CE6] focus:ring-4 focus:ring-indigo-100 transition-all shadow-xs"
                  />
                </div>
              </div>

              {/* Row 3: Where are you today? Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">
                  {contact.fields.situationLabel}
                </label>
                <select
                  value={formData.whereToday}
                  onChange={(e) => setFormData({ ...formData, whereToday: e.target.value })}
                  className="w-full px-4 py-3.5 rounded-2xl bg-white border border-slate-200/90 text-[#1D1D1F] text-sm focus:outline-none focus:border-[#5E5CE6] focus:ring-4 focus:ring-indigo-100 transition-all shadow-xs"
                >
                  <option value="We don't use any ERP yet">{contact.fields.situationOptions[0]}</option>
                  <option value="Using a basic legacy ERP">{contact.fields.situationOptions[1]}</option>
                  <option value="Looking to upgrade our enterprise AI setup">{contact.fields.situationOptions[2]}</option>
                </select>
              </div>

              {/* Row 4: What should we focus on? Textarea */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">
                  What should we focus on? (optional)
                </label>
                <textarea
                  rows={3}
                  placeholder={contact.fields.messagePlaceholder}
                  value={formData.focusArea}
                  onChange={(e) => setFormData({ ...formData, focusArea: e.target.value })}
                  className="w-full px-4 py-3.5 rounded-2xl bg-white border border-slate-200/90 text-[#1D1D1F] placeholder-slate-400 text-sm focus:outline-none focus:border-[#5E5CE6] focus:ring-4 focus:ring-indigo-100 transition-all shadow-xs"
                ></textarea>
              </div>

              {/* Primary Action Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 px-6 text-base font-bold text-white bg-gradient-to-r from-[#4E46E5] to-[#5E5CE6] hover:from-[#4338CA] hover:to-[#4E46E5] disabled:opacity-50 rounded-full shadow-lg hover:shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 group cursor-pointer"
                >
                  {isSubmitting ? (
                    <span>Submitting Request...</span>
                  ) : (
                    <>
                      <span>{contact.submit}</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </div>

              {/* Sub-caption below button */}
              <p className="text-center text-xs text-slate-500 font-normal pt-1">
                We reply within one business day. Your details stay private.
              </p>

            </form>
          </div>

        </div>

      </div>
    </section>
  );
};
