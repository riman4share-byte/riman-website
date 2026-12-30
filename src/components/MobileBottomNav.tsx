import { Link, useLocation } from 'react-router-dom';
import { MessageCircle, CalendarCheck, Phone } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useSettings } from '../contexts/SettingsContext';

/**
 * Mobile conversion bar — WhatsApp · Book Appointment · Call.
 * Replaces the old Home/Search/Bag tab bar: brides arriving from Instagram
 * need one-tap contact, not app navigation (the header menu covers that).
 * Hidden where it would fight the task: checkout, admin, appointment, auth.
 */
const HIDDEN_PREFIXES = ['/checkout', '/payment', '/admin', '/appointment', '/auth'];

export default function MobileBottomNav() {
  const location = useLocation();
  const { t } = useLanguage();
  const { settings } = useSettings();
  if (HIDDEN_PREFIXES.some((r) => location.pathname.startsWith(r))) return null;

  const digits = settings.social.whatsapp.replace(/[^\d]/g, '') || '971508084592';
  const item =
    'relative flex flex-col items-center justify-center gap-1 min-h-16 text-bone/70 active:text-terracotta-light active:scale-[0.97] transition duration-300';

  return (
    <nav
      aria-label={t('nav.book_appointment')}
      className="fixed bottom-0 left-0 w-full bg-onyx/95 backdrop-blur border-t border-terracotta/25 z-[100] grid grid-cols-3 md:hidden pb-[env(safe-area-inset-bottom,0px)]"
    >
      <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" className={item} aria-label={t('common.whatsapp_label')}>
        <MessageCircle className="w-5 h-5" />
        <span className="text-micro uppercase tracking-widest font-bold">{t('nav.whatsapp')}</span>
      </a>
      <Link to="/appointment" className="relative flex flex-col items-center justify-center gap-1 min-h-16 bg-terracotta text-white active:scale-[0.97] transition duration-300">
        <CalendarCheck className="w-5 h-5" />
        <span className="text-micro uppercase tracking-widest font-bold">{t('nav.book_appointment')}</span>
      </Link>
      <a href={`tel:+${digits}`} className={item} aria-label={t('nav.call')}>
        <Phone className="w-5 h-5" />
        <span className="text-micro uppercase tracking-widest font-bold">{t('nav.call')}</span>
      </a>
    </nav>
  );
}
