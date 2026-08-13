/**
 * Single source of truth for public contact details.
 *
 * WHATSAPP_NUMBER is the wa.me target — country code + digits only, no
 * spaces, plus signs or dashes. WHATSAPP_DISPLAY is what users see.
 *
 * These are also duplicated in the pre-rendered shells (frontend/index.html,
 * erp-for-first-time-buyers.html, replace-legacy-erp.html) as visible copy and
 * Organization contactPoint schema — update those too when this changes.
 */
export const WHATSAPP_NUMBER = '16477616277';
export const WHATSAPP_DISPLAY = '+1 647-761-6277';
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;
export const CONTACT_EMAIL = 'hello@venusglobaltech.com';
