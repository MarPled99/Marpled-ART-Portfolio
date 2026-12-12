import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ExternalLink,
  Instagram,
  Mail,
  Menu,
  MessageCircle,
  X,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { useAmbientAudio } from '../hooks/useAmbientAudio';
import { buildWhatsAppUrl } from '../lib/supabase';
import './Navbar.css';

const TikTokIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

export const Navbar: React.FC = () => {
  const { proyectos, config } = useSiteData();
  const { isPlaying, toggle, currentTrackLabel } = useAmbientAudio(config.pistas_audio);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const handleOpenMenu = (menuName: string) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpenMenu(menuName);
  };

  const handleScheduleClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setOpenMenu(null);
      closeTimerRef.current = null;
    }, 180);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const goToAnchor = (hash: string) => {
    setOpenMenu(null);
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/${hash}`);
      setTimeout(() => {
        const el = document.querySelector(hash);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      const el = document.querySelector(hash);
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const whatsappGeneralUrl = buildWhatsAppUrl(
    config.whatsapp_numero,
    'Hola MarPled, vi tu página y me gustaría mayor información sobre...'
  );

  return (
    <>
      <header className="site-header" ref={headerRef}>
        <div className="header-inner">
          {/* 1. Logo MarPled */}
          <Link to="/" className="brand-logo" aria-label="MarPled Inicio">
            <img src="/assets/identidad/logo-marpledart.svg" alt="Logo MarPled" />
            <span className="brand-name">MarPled</span>
          </Link>

          {/* Navegación Central (orden exacto) */}
          <nav className="nav-desktop" aria-label="Navegación principal">
            {/* 2. Inicio */}
            <div
              className="nav-item"
              onMouseEnter={() => handleOpenMenu('inicio')}
              onMouseLeave={handleScheduleClose}
            >
              <button
                type="button"
                className={`nav-trigger ${location.pathname === '/' ? 'active' : ''}`}
                onClick={() => setOpenMenu(openMenu === 'inicio' ? null : 'inicio')}
              >
                Inicio <ChevronDown size={14} />
              </button>
              {openMenu === 'inicio' && (
                <div className="nav-dropdown">
                  <button
                    type="button"
                    className="nav-dropdown-link"
                    onClick={() => goToAnchor('#inicio')}
                  >
                    Galería de Obras
                  </button>
                  <button
                    type="button"
                    className="nav-dropdown-link"
                    onClick={() => goToAnchor('#statement')}
                  >
                    Statement
                  </button>
                </div>
              )}
            </div>

            {/* 3. Obras Disponibles */}
            <div
              className="nav-item"
              onMouseEnter={() => handleOpenMenu('obras')}
              onMouseLeave={handleScheduleClose}
            >
              <button
                type="button"
                className={`nav-trigger ${location.pathname.startsWith('/obras') ? 'active' : ''}`}
                onClick={() => setOpenMenu(openMenu === 'obras' ? null : 'obras')}
              >
                Obras Disponibles <ChevronDown size={14} />
              </button>
              {openMenu === 'obras' && (
                <div className="nav-dropdown">
                  <Link to="/obras/dibujo" className="nav-dropdown-link">
                    Dibujo
                  </Link>
                  <Link to="/obras/pintura" className="nav-dropdown-link">
                    Pintura
                  </Link>
                  <Link to="/obras/grabado" className="nav-dropdown-link">
                    Grabado
                  </Link>
                  <Link to="/obras/prints" className="nav-dropdown-link">
                    Prints
                  </Link>
                  <Link to="/obras" className="nav-dropdown-link">
                    Ver todo el catálogo
                  </Link>
                </div>
              )}
            </div>

            {/* 4. Proyectos (escalable desde Supabase) */}
            <div
              className="nav-item"
              onMouseEnter={() => handleOpenMenu('proyectos')}
              onMouseLeave={handleScheduleClose}
            >
              <button
                type="button"
                className={`nav-trigger ${location.pathname.startsWith('/proyectos') ? 'active' : ''}`}
                onClick={() => setOpenMenu(openMenu === 'proyectos' ? null : 'proyectos')}
              >
                Proyectos <ChevronDown size={14} />
              </button>
              {openMenu === 'proyectos' && (
                <div className="nav-dropdown">
                  {proyectos.map((p) => (
                    <Link
                      key={p.id}
                      to={`/proyectos/${p.slug}`}
                      className="nav-dropdown-link"
                    >
                      <span>
                        {p.titulo}
                        <span className="nav-dropdown-sub">{p.anio}</span>
                      </span>
                    </Link>
                  ))}
                  <Link to="/proyectos" className="nav-dropdown-link">
                    Todos los proyectos
                  </Link>
                </div>
              )}
            </div>

            {/* 5. Servicios */}
            <div
              className="nav-item"
              onMouseEnter={() => handleOpenMenu('servicios')}
              onMouseLeave={handleScheduleClose}
            >
              <button
                type="button"
                className={`nav-trigger ${location.pathname.startsWith('/servicios') ? 'active' : ''}`}
                onClick={() => setOpenMenu(openMenu === 'servicios' ? null : 'servicios')}
              >
                Servicios <ChevronDown size={14} />
              </button>
              {openMenu === 'servicios' && (
                <div className="nav-dropdown">
                  <Link to="/servicios#murales" className="nav-dropdown-link">
                    Murales
                  </Link>
                  <Link to="/servicios#retratos" className="nav-dropdown-link">
                    Retratos
                  </Link>
                  <Link to="/servicios#tatuajes" className="nav-dropdown-link">
                    Tatuajes personalizados
                  </Link>
                  <Link to="/servicios#digitalizacion-vhs" className="nav-dropdown-link">
                    Digitalización de cintas VHS
                  </Link>
                </div>
              )}
            </div>

            {/* 6. Biografía */}
            <Link
              to="/biografia"
              className={`nav-trigger ${location.pathname === '/biografia' ? 'active' : ''}`}
            >
              Biografía
            </Link>

            {/* 7. Separador vertical | + MEDIAGUA STUDIO */}
            <span className="nav-separator" aria-hidden="true" />

            <div
              className="nav-item"
              onMouseEnter={() => handleOpenMenu('mediagua')}
              onMouseLeave={handleScheduleClose}
            >
              <button
                type="button"
                className={`nav-trigger nav-trigger-studio ${
                  location.pathname.startsWith('/mediagua-studio') ? 'active' : ''
                }`}
                onClick={() => setOpenMenu(openMenu === 'mediagua' ? null : 'mediagua')}
              >
                MEDIAGUA STUDIO <ChevronDown size={14} />
              </button>
              {openMenu === 'mediagua' && (
                <div className="nav-dropdown">
                  <Link to="/mediagua-studio#cursos" className="nav-dropdown-link">
                    Cursos y Talleres
                  </Link>
                  <Link to="/mediagua-studio#inscripcion" className="nav-dropdown-link">
                    Formularios de Inscripción
                  </Link>
                  <a
                    href={config.drive_url}
                    target="_blank"
                    rel="noreferrer"
                    className="nav-dropdown-link"
                  >
                    <span>
                      DRIVE
                      <span className="nav-dropdown-sub">Material PDF about ART</span>
                    </span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              )}
            </div>
          </nav>

          {/* 8. MÚSICA + 9. Hablemos + Hamburguesa móvil */}
          <div className="header-actions">
            <button
              type="button"
              className={`music-btn ${isPlaying ? 'playing' : ''}`}
              onClick={toggle}
              title={
                isPlaying
                  ? `Reproduciendo: ${currentTrackLabel} (clic para pausar)`
                  : 'Activar música ambiental instrumental'
              }
              aria-pressed={isPlaying}
            >
              <span className="eq-bars" aria-hidden="true">
                <span className="eq-bar" />
                <span className="eq-bar" />
                <span className="eq-bar" />
              </span>
              <span>MÚSICA</span>
              <span className="music-state-text">{isPlaying ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              className="hablemos-btn"
              onClick={() => setContactOpen(true)}
            >
              Hablemos
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            >
              {mobileOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
      </header>

      {/* Menú móvil colapsable (mantiene visibles Logo, MÚSICA y Hablemos arriba) */}
      {mobileOpen && (
        <div className="mobile-drawer" role="dialog" aria-label="Menú móvil">
          <div className="mobile-link-group">
            <p className="mobile-section-title">Inicio</p>
            <button
              type="button"
              className="mobile-link"
              onClick={() => goToAnchor('#inicio')}
            >
              Galería de Obras
            </button>
            <button
              type="button"
              className="mobile-link"
              onClick={() => goToAnchor('#statement')}
            >
              Statement
            </button>
          </div>

          <div className="mobile-link-group">
            <p className="mobile-section-title">Obras Disponibles</p>
            <Link to="/obras/dibujo" className="mobile-link">
              Dibujo
            </Link>
            <Link to="/obras/pintura" className="mobile-link">
              Pintura
            </Link>
            <Link to="/obras/grabado" className="mobile-link">
              Grabado
            </Link>
            <Link to="/obras/prints" className="mobile-link">
              Prints
            </Link>
          </div>

          <div className="mobile-link-group">
            <p className="mobile-section-title">Proyectos</p>
            {proyectos.map((p) => (
              <Link key={p.id} to={`/proyectos/${p.slug}`} className="mobile-link">
                {p.titulo}
              </Link>
            ))}
          </div>

          <div className="mobile-link-group">
            <p className="mobile-section-title">Servicios</p>
            <Link to="/servicios#murales" className="mobile-link">
              Murales
            </Link>
            <Link to="/servicios#retratos" className="mobile-link">
              Retratos
            </Link>
            <Link to="/servicios#tatuajes" className="mobile-link">
              Tatuajes personalizados
            </Link>
            <Link to="/servicios#digitalizacion-vhs" className="mobile-link">
              Digitalización de cintas VHS
            </Link>
          </div>

          <div className="mobile-link-group">
            <Link to="/biografia" className="mobile-link">
              Biografía
            </Link>
          </div>

          <div className="mobile-link-group" style={{ borderBottom: 'none' }}>
            <p className="mobile-section-title">Mediagua Studio</p>
            <Link to="/mediagua-studio#cursos" className="mobile-link">
              Cursos y Talleres
            </Link>
            <Link to="/mediagua-studio#inscripcion" className="mobile-link">
              Formularios de Inscripción
            </Link>
            <a
              href={config.drive_url}
              target="_blank"
              rel="noreferrer"
              className="mobile-link"
            >
              <span>DRIVE — Material PDF about ART</span>
              <ExternalLink size={16} />
            </a>
          </div>
        </div>
      )}

      {/* Panel flotante Hablemos */}
      {contactOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setContactOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Panel de contacto Hablemos"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '1rem',
              }}
            >
              <div>
                <span className="eyebrow">Contacto Directo</span>
                <h2 style={{ fontSize: '1.8rem', fontWeight: 400, marginTop: '0.35rem' }}>
                  Hablemos
                </h2>
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem', marginTop: '0.35rem' }}>
                  Consultas sobre obra disponible, encargos, murales, tatuajes o talleres en Mediagua Studio.
                </p>
              </div>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setContactOpen(false)}
                aria-label="Cerrar panel"
              >
                <X size={20} />
              </button>
            </div>

            <div className="contact-panel-links">
              <a
                href={whatsappGeneralUrl}
                target="_blank"
                rel="noreferrer"
                className="contact-card-link"
              >
                <div className="contact-card-left">
                  <MessageCircle size={22} color="#2ea399" />
                  <div>
                    <div style={{ fontWeight: 500 }}>WhatsApp Directo</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                      {config.whatsapp_numero}
                    </div>
                  </div>
                </div>
                <ExternalLink size={16} color="var(--ink-muted)" />
              </a>

              <a
                href={`mailto:${config.email_contacto}?subject=${encodeURIComponent(
                  'Consulta desde web MarPled'
                )}`}
                className="contact-card-link"
              >
                <div className="contact-card-left">
                  <Mail size={22} color="#2ea399" />
                  <div>
                    <div style={{ fontWeight: 500 }}>Correo Electrónico</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                      {config.email_contacto}
                    </div>
                  </div>
                </div>
                <ExternalLink size={16} color="var(--ink-muted)" />
              </a>
            </div>

            <div className="contact-socials">
              <a
                href={config.instagram_url}
                target="_blank"
                rel="noreferrer"
                className="social-pill"
              >
                <Instagram size={18} /> Instagram
              </a>
              <a
                href={config.tiktok_url}
                target="_blank"
                rel="noreferrer"
                className="social-pill"
              >
                <TikTokIcon size={17} /> TikTok
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
