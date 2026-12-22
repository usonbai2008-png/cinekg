import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Phone, Send } from 'lucide-react';
import { Logo } from './Logo';
import { NavLinks } from './NavLinks';

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <Logo />
          <p className="muted footer__about">{t('footer.about')}</p>
        </div>
        <NavLinks className="footer__nav" />
        <div className="footer__contacts">
          <span><MapPin size={16} /> {t('footer.address')}</span>
          <span><Phone size={16} /> +996 (555) 12-34-56</span>
          <span><Send size={16} /> @cinekg</span>
        </div>
      </div>
      <div className="container footer__bottom muted">
        © {new Date().getFullYear()} CineKG. {t('footer.rights')} · <Link to="/privacy">{t('footer.privacy')}</Link>
      </div>
    </footer>
  );
}
