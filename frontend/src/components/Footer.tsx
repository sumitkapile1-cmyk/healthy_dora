import { Link } from 'react-router-dom';
import { siteConfig } from '../config';
import './Footer.css';

const socials = [
  { key: 'instagram', label: 'Instagram', icon: 'fa-instagram' },
  { key: 'facebook', label: 'Facebook', icon: 'fa-facebook-f' },
  { key: 'whatsapp', label: 'WhatsApp', icon: 'fa-whatsapp' },
  { key: 'youtube', label: 'YouTube', icon: 'fa-youtube' },
];

const links = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/process', label: 'Our Process' },
  { to: '/bulk-orders', label: 'Bulk Orders' },
  { to: '/about', label: 'Our Story' },
  { to: '/contact', label: 'Contact' },
  { to: '/faq', label: 'FAQ' },
  { to: '/shipping', label: 'Shipping' },
  { to: '/returns', label: 'Returns' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__glow" aria-hidden="true" />
      <div className="site-footer__inner">
        <Link to="/" aria-label="Healthy DORA home" className="footer-logo">
          <img src="/images/logo/dora-logo-light.svg" alt="Healthy DORA" className="h-14 w-auto object-contain" />
        </Link>

        <ul className="footer-socials" aria-label="Social media links">
          {socials
            .filter((s) => siteConfig.social[s.key])
            .map((s) => (
              <li key={s.key}>
                <a
                  href={siteConfig.social[s.key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`fa-brands ${s.icon}`}
                  data-tooltip={s.label}
                  aria-label={s.label}
                />
              </li>
            ))}
        </ul>

        <ul className="footer-links" aria-label="Footer navigation">
          {links.map((l) => (
            <li key={l.to}>
              <Link to={l.to}>{l.label}</Link>
            </li>
          ))}
        </ul>

        <p className="footer-legal">
          © {new Date().getFullYear()} {siteConfig.parent}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
