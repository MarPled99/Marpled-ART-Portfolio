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
import { playBubblePop } from '../utils/uiSound';
import { MediaguaLogo } from './MediaguaLogo';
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
  const [mobileSubmenu, setMobileSubmenu] = useState<string | null>('obras');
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
          {/* 1. Logo dinámico: Mediagua Studio en /mediagua-studio, MarPled en el resto del sitio */}
          <div className="brand-cluster">
            {location.pathname.startsWith('/mediagua-studio') ? (
              <Link
                to="/mediagua-studio#sobre-el-estudio"
                className="brand-logo brand-logo--mediagua"
                aria-label="Mediagua Studio Inicio"
              >
                <span className="brand-mediagua-seal">
                  <MediaguaLogo style={{ width: '100%', height: '100%' }} />
                </span>
                <span className="brand-name">Mediagua</span>
              </Link>
            ) : (
              <Link to="/" className="brand-logo" aria-label="MarPled Inicio">
                <img src="/assets/identidad/logo-marpledart.svg" alt="Logo MarPled" />
                <span className="brand-name">MarPled</span>
              </Link>
            )}

            <button
              type="button"
              className={`mobile-menu-btn ${mobileOpen ? 'open' : ''}`}
              onClick={() => {
                playBubblePop('soft');
                setMobileOpen((prev) => !prev);
              }}
              aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú principal'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={19} /> : <Menu size={19} />}
              <span className="mobile-menu-label">Menú</span>
            </button>
          </div>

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
                  <Link to="/mediagua-studio#sobre-el-estudio" className="nav-dropdown-link">
                    Sobre el estudio
                  </Link>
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
          </div>
        </div>
      </header>

      {/* Ventana flotante centrada de navegación móvil con subtemas desplegables hacia abajo */}
      {mobileOpen && (
        <div
          className="mobile-floating-backdrop"
          onClick={() => setMobileOpen(false)}
          role="presentation"
        >
          <nav
            className="mobile-floating-card"
            role="dialog"
            aria-label="Menú móvil principal"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Inicio */}
            <div className="mobile-accordion-item">
              <button
                type="button"
                className={`mobile-accordion-trigger ${mobileSubmenu === 'inicio' ? 'open' : ''}`}
                onClick={() => {
                  playBubblePop('soft');
                  setMobileSubmenu(mobileSubmenu === 'inicio' ? null : 'inicio');
                }}
              >
                <span>Inicio</span>
                <ChevronDown size={16} className="mobile-chevron" />
              </button>
              {mobileSubmenu === 'inicio' && (
                <div className="mobile-accordion-panel">
                  <button
                    type="button"
                    className="mobile-sublink"
                    onClick={() => {
                      playBubblePop('soft');
                      goToAnchor('#inicio');
                    }}
                  >
                    Galería de Obras
                  </button>
                  <button
                    type="button"
                    className="mobile-sublink"
                    onClick={() => {
                      playBubblePop('soft');
                      goToAnchor('#statement');
                    }}
                  >
                    Statement
                  </button>
                </div>
              )}
            </div>

            {/* Obras Disponibles */}
            <div className="mobile-accordion-item">
              <button
                type="button"
                className={`mobile-accordion-trigger ${mobileSubmenu === 'obras' ? 'open' : ''}`}
                onClick={() => {
                  playBubblePop('soft');
                  setMobileSubmenu(mobileSubmenu === 'obras' ? null : 'obras');
                }}
              >
                <span>Obras Disponibles</span>
                <ChevronDown size={16} className="mobile-chevron" />
              </button>
              {mobileSubmenu === 'obras' && (
                <div className="mobile-accordion-panel">
                  <Link to="/obras/dibujo" className="mobile-sublink" onClick={() => playBubblePop('soft')}>
                    Dibujo
                  </Link>
                  <Link to="/obras/pintura" className="mobile-sublink" onClick={() => playBubblePop('soft')}>
                    Pintura
                  </Link>
                  <Link to="/obras/grabado" className="mobile-sublink" onClick={() => playBubblePop('soft')}>
                    Grabado
                  </Link>
                  <Link to="/obras/prints" className="mobile-sublink" onClick={() => playBubblePop('soft')}>
                    Prints
                  </Link>
                  <Link to="/obras" className="mobile-sublink" onClick={() => playBubblePop('soft')}>
                    Ver todo el catálogo
                  </Link>
                </div>
              )}
            </div>

            {/* Proyectos */}
            <div className="mobile-accordion-item">
              <button
                type="button"
                className={`mobile-accordion-trigger ${mobileSubmenu === 'proyectos' ? 'open' : ''}`}
                onClick={() => {
                  playBubblePop('soft');
                  setMobileSubmenu(mobileSubmenu === 'proyectos' ? null : 'proyectos');
                }}
              >
                <span>Proyectos</span>
                <ChevronDown size={16} className="mobile-chevron" />
              </button>
              {mobileSubmenu === 'proyectos' && (
                <div className="mobile-accordion-panel">
                  {proyectos.map((p) => (
                    <Link
                      key={p.id}
                      to={`/proyectos/${p.slug}`}
                      className="mobile-sublink"
                      onClick={() => playBubblePop('soft')}
                    >
                      {p.titulo} ({p.anio})
                    </Link>
                  ))}
                  <Link to="/proyectos" className="mobile-sublink" onClick={() => playBubblePop('soft')}>
                    Todos los proyectos
                  </Link>
                </div>
              )}
            </div>

            {/* Servicios */}
            <div className="mobile-accordion-item">
              <button
                type="button"
                className={`mobile-accordion-trigger ${mobileSubmenu === 'servicios' ? 'open' : ''}`}
                onClick={() => {
                  playBubblePop('soft');
                  setMobileSubmenu(mobileSubmenu === 'servicios' ? null : 'servicios');
                }}
              >
                <span>Servicios</span>
                <ChevronDown size={16} className="mobile-chevron" />
              </button>
              {mobileSubmenu === 'servicios' && (
                <div className="mobile-accordion-panel">
                  <Link to="/servicios#murales" className="mobile-sublink" onClick={() => playBubblePop('soft')}>
                    Murales
                  </Link>
                  <Link to="/servicios#retratos" className="mobile-sublink" onClick={() => playBubblePop('soft')}>
                    Retratos
                  </Link>
                  <Link to="/servicios#tatuajes" className="mobile-sublink" onClick={() => playBubblePop('soft')}>
                    Tatuajes personalizados
                  </Link>
                  <Link to="/servicios#digitalizacion-vhs" className="mobile-sublink" onClick={() => playBubblePop('soft')}>
                    Digitalización de cintas VHS
                  </Link>
                </div>
              )}
            </div>

            {/* Biografía */}
            <div className="mobile-accordion-item">
              <Link
                to="/biografia"
                className="mobile-accordion-trigger mobile-direct-link"
                onClick={() => playBubblePop('soft')}
              >
                <span>Biografía</span>
              </Link>
            </div>

            {/* Mediagua Studio */}
            <div className="mobile-accordion-item" style={{ borderBottom: 'none' }}>
              <button
                type="button"
                className={`mobile-accordion-trigger mobile-studio-trigger ${
                  mobileSubmenu === 'mediagua' ? 'open' : ''
                }`}
                onClick={() => {
                  playBubblePop('soft');
                  setMobileSubmenu(mobileSubmenu === 'mediagua' ? null : 'mediagua');
                }}
              >
                <span>MEDIAGUA STUDIO</span>
                <ChevronDown size={16} className="mobile-chevron" />
              </button>
              {mobileSubmenu === 'mediagua' && (
                <div className="mobile-accordion-panel">
                  <Link
                    to="/mediagua-studio#sobre-el-estudio"
                    className="mobile-sublink"
                    onClick={() => playBubblePop('soft')}
                  >
                    Sobre el estudio
                  </Link>
                  <Link to="/mediagua-studio#cursos" className="mobile-sublink" onClick={() => playBubblePop('soft')}>
                    Cursos y Talleres
                  </Link>
                  <Link to="/mediagua-studio#inscripcion" className="mobile-sublink" onClick={() => playBubblePop('soft')}>
                    Formularios de Inscripción
                  </Link>
                  <a
                    href={config.drive_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mobile-sublink"
                  >
                    <span>DRIVE — Material PDF about ART</span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              )}
            </div>

            {/* MÚSICA y Hablemos dentro de la ventana de opciones móvil */}
            <div className="mobile-floating-actions">
              <button
                type="button"
                className={`music-btn mobile-action-btn ${isPlaying ? 'playing' : ''}`}
                onClick={toggle}
                aria-pressed={isPlaying}
              >
                <span className="eq-bars" aria-hidden="true">
                  <span className="eq-bar" />
                  <span className="eq-bar" />
                  <span className="eq-bar" />
                </span>
                <span>MÚSICA</span>
                <span>{isPlaying ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                className="hablemos-btn mobile-action-btn"
                onClick={() => {
                  setMobileOpen(false);
                  setContactOpen(true);
                }}
              >
                Hablemos
              </button>
            </div>
          </nav>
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
