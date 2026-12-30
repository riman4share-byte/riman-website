import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { isSupabaseConfigured } from '../services/supabase';
import { useToast } from './ToastContext';

interface SiteSettings {
  branding: { siteName: string; tagline: string; logoText: string };
  contact: { email: string; phone: string; address: string; hours: string };
  social: { instagram: string; whatsapp: string; facebook: string; twitter: string; youtube: string; tiktok: string; pinterest: string };
  homepage: { heroTitle: string; heroSubtitle: string; heroCta: string; heroBgImage: string; aboutTitle: string; aboutDescription: string; brandQuote: string; featuredTitle: string };
  features: { newsletter: boolean; whatsappBtn: boolean; preloader: boolean; instagramFeed: boolean; cookieBanner: boolean; scrollReveal: boolean; threeDViewer: boolean };
  policies: { rentalPeriodDays: number; depositAmount: number; insuranceText: string; lateReturnFee: string; shippingInfo: string; returnPolicy: string };
  advanced: { metaDescription: string; ogImageUrl: string; keywords: string; gaId: string; plausibleDomain: string; fathomSiteId: string; maintenanceMode: boolean; maintenanceMessage: string; customHeadCode: string };
}

interface SettingsContextType {
  settings: SiteSettings;
  updateSetting: <K extends keyof SiteSettings>(section: K, key: string, value: any) => Promise<void>;
  isLoading: boolean;
}

const defaultSettings: SiteSettings = {
  branding: { siteName: 'Riman Fashion', tagline: 'Bridal · Engagement · Evening Couture — Sharjah, UAE', logoText: 'Riman' },
  contact: { email: 'info@riman.ae', phone: '+971 50 808 4592', address: 'Al Zahra St, Sharjah, UAE', hours: 'Sat-Thu, 10am - 10pm' },
  social: { instagram: '@rimanfashion', whatsapp: '+971508084592', facebook: 'rimanfashion', twitter: 'rimanfashion', youtube: 'rimanfashion', tiktok: '@rimanfashion', pinterest: 'rimanfashion' },
  homepage: { heroTitle: 'Reverie & Essence', heroSubtitle: "Sharjah's Most Majestic Couture", heroCta: 'Request A Private Viewing', heroBgImage: '/images/hero-default.jpg', aboutTitle: 'The Riman Legacy', aboutDescription: 'Founded in the vibrant cultural landscape of Sharjah.', brandQuote: 'In the heart of Sharjah, we weave dreams into silk.', featuredTitle: 'Featured Designs' },
  features: { newsletter: true, whatsappBtn: true, preloader: true, instagramFeed: true, cookieBanner: true, scrollReveal: true, threeDViewer: true },
  policies: { rentalPeriodDays: 7, depositAmount: 5000, insuranceText: '7-day hire, return on day eight. Includes eco-friendly dry cleaning and couture insurance. The refundable security deposit is 2× the rental price and is returned in full within 5 working days of return.', lateReturnFee: 'AED 500 per day after the hire period ends.', shippingInfo: 'Worldwide delivery — arranged and confirmed by the atelier owner via WhatsApp.', returnPolicy: 'Reservation only. Owner confirms every order. All sales confirmed via WhatsApp.' },
  advanced: { metaDescription: "Riman Fashion — International bridal brand in Sharjah — bridal and evening couture.", ogImageUrl: '', keywords: 'bridal gowns, evening dresses, couture, Sharjah, UAE', gaId: '', plausibleDomain: '', fathomSiteId: '', maintenanceMode: false, maintenanceMessage: 'Our atelier is currently being curated.', customHeadCode: '' },
};

/**
 * One-time contact migration (2026-12-30): the official Instagram
 * @rimanfashion lists +971 50 808 4592, but Supabase admin settings still
 * hold the old +971 55 373 0792 / riman.fashion.ae and override code
 * defaults. Rewrite exactly those legacy values on load so visitors see
 * the correct booking number. Safe to remove once Admin → Settings is
 * updated in the database; any other value Kais sets is untouched.
 */
function migrateLegacyContact(settings: SiteSettings): SiteSettings {
  const digits = (v: string) => (v || '').replace(/[^\d]/g, '');
  const next = { ...settings, contact: { ...settings.contact }, social: { ...settings.social } };
  if (digits(next.contact.phone) === '971553730792') next.contact.phone = '+971 50 808 4592';
  if (digits(next.social.whatsapp) === '971553730792') next.social.whatsapp = '+971508084592';
  if (/riman\.fashion\.ae/i.test(next.social.instagram)) next.social.instagram = '@rimanfashion';
  return next;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    loadFromSupabase();
  }, []);

  const loadFromSupabase = async () => {
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    let settled = false;
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        setIsLoading(false);
      }
    }, 5000);

    try {
      const { fetchSiteSettings } = await import('../services/siteContent');
      const remote = await Promise.race([
        fetchSiteSettings(),
        new Promise<Record<string, never>>((resolve) => setTimeout(() => resolve({}), 4000)),
      ]);
      if (Object.keys(remote).length > 0) {
        setSettings(prev => {
          const merged = { ...prev };
          for (const [key, value] of Object.entries(remote)) {
            if (key in merged) {
              (merged as any)[key] = { ...(merged as any)[key], ...value };
            }
          }
          return migrateLegacyContact(merged);
        });
      }
    } catch (err) {
      console.error('[Riman] Failed to load settings from Supabase:', err);
    } finally {
      clearTimeout(timeout);
      if (!settled) {
        settled = true;
        setIsLoading(false);
      }
    }
  };

  const updateSetting = async <K extends keyof SiteSettings>(section: K, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [section]: { ...(prev[section] as any), [key]: value },
    }));

    if (isSupabaseConfigured) {
      try {
        const { updateSiteSetting } = await import('../services/siteContent');
        const currentSection = settings[section];
        const updatedSection = { ...(currentSection as any), [key]: value };
        await updateSiteSetting(section, updatedSection);
      } catch (err) {
        console.error(`[Riman] Failed to save setting ${section}.${key}:`, err);
        addToast({ type: 'error', title: 'Save Failed', message: `Could not save ${section} setting to the server.` });
      }
    }
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSetting, isLoading }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}

export type { SiteSettings };
