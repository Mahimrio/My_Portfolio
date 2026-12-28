import { useState, useEffect } from 'react';
import brandLogo from '../assets/logo.png';
import { handleFileDownloadClick } from '../lib/downloadFile';
import { isMotionPaused } from '../lib/motion';

const footerNavLinks = [
  { label: 'About', href: '#about' },
  { label: 'Education', href: '#education' },
  { label: 'Skills', href: '#skills' },
  { label: 'Achievements', href: '#achievements' },
  { label: 'Projects', href: '#projects' },
  { label: 'Research', href: '#research' },
  { label: 'Certificates', href: '#certificates' },
  { label: 'Moments', href: '#moments' },
  { label: 'Contact', href: '#contact' },
  { label: 'Socials', href: '#presence' },
];

const Footer = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 300);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: isMotionPaused() ? 'instant' : 'smooth' });

  const baseUrl = import.meta.env.BASE_URL;

  return (
    <>
      {/* Floating back-to-top button */}
      <button
        type="button"
        className={`back-to-top-btn ${visible ? 'visible' : ''}`}
        onClick={scrollToTop}
        aria-label="Back to top"
        title="Back to top"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
          <path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6 1.41 1.41z" />
        </svg>
      </button>

      <footer className="footer">
        <div className="footer-top-glow" aria-hidden="true" />

        <div className="footer-content">
          <div className="footer-grid">
            {/* Brand Column */}
            <div className="footer-brand">
              <button
                type="button"
                className="footer-logo"
                onClick={scrollToTop}
                aria-label="Back to top"
              >
                <img src={brandLogo} alt="" className="brand-logo-mark brand-logo-mark--footer" aria-hidden="true" />
                <span className="brand-logo-text">
                  Rianto<span className="brand-logo-accent">.dev</span>
                </span>
              </button>
              <p className="footer-tagline">
                Building the future, one commit at a time.
              </p>
              <div className="footer-status">
                <span className="footer-status-dot" aria-hidden="true" />
                <span>Dhaka, Bangladesh &middot; Open to opportunities</span>
              </div>
            </div>

            {/* Explore / Navigation Column */}
            <div className="footer-nav-col">
              <h3 className="footer-col-title">Explore</h3>
              <nav className="footer-links" aria-label="Footer navigation">
                {footerNavLinks.map((link) => (
                  <a key={link.href} href={link.href}>
                    {link.label}
                  </a>
                ))}
              </nav>
            </div>

            {/* Connect & Documents Column */}
            <div className="footer-connect-col">
              <h3 className="footer-col-title">Connect</h3>
              <div className="footer-social-row">
                <a
                  href="https://github.com/Mahimrio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-btn"
                  aria-label="GitHub"
                  title="GitHub"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                  </svg>
                </a>
                <a
                  href="https://www.linkedin.com/in/mahimrio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-btn"
                  aria-label="LinkedIn"
                  title="LinkedIn"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                  </svg>
                </a>
                <a
                  href="mailto:rockrianto231@gmail.com"
                  className="footer-social-btn"
                  aria-label="Email"
                  title="Email"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </a>
                <a
                  href="https://wa.me/8801609302952"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-btn"
                  aria-label="WhatsApp"
                  title="WhatsApp"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.438 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
                  </svg>
                </a>
              </div>

              <div className="footer-docs-row">
                <a
                  href={`${baseUrl}cv.pdf`}
                  download="Mahim_Abdullah_Rianto_CV.pdf"
                  onClick={(e) => handleFileDownloadClick(e, `${baseUrl}cv.pdf`, 'Mahim_Abdullah_Rianto_CV.pdf')}
                  className="footer-doc-link"
                >
                  CV (PDF)
                </a>
                <a
                  href={`${baseUrl}resume.pdf`}
                  download="Mahim_Abdullah_Rianto_Resume.pdf"
                  onClick={(e) => handleFileDownloadClick(e, `${baseUrl}resume.pdf`, 'Mahim_Abdullah_Rianto_Resume.pdf')}
                  className="footer-doc-link"
                >
                  Resume (PDF)
                </a>
              </div>
            </div>
          </div>

          <div className="footer-divider" />

          <div className="footer-bottom">
            <p className="footer-copy">
              &copy; {new Date().getFullYear()} Mahim Abdullah Rianto. All rights reserved.
            </p>
            <a
              href="#/admin"
              className="footer-admin-link"
              aria-label="Admin Panel"
              title="Admin Panel"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </a>
          </div>
        </div>
      </footer>
    </>
  );
};

export default Footer;
