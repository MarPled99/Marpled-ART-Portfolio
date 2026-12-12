import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Lock, Play } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { REPLAY_INTRO_EVENT } from './IntroFirma';

export const Footer: React.FC = () => {
  const { config } = useSiteData();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.9rem' }}>
              <img
                src="/assets/identidad/logo-marpledart.svg"
                alt="MarPled"
                style={{ width: 32, height: 32, filter: 'brightness(0) invert(0.95)' }}
              />
              <span style={{ fontWeight: 600, letterSpacing: '0.16em', color: 'var(--ink-primary)' }}>
                MARPLED
              </span>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', maxWidth: '34ch' }}>
              Obra visual de Marco Pilaguano y estudio físico independiente Mediagua Studio, desde
              el sur de Quito, Ecuador.
            </p>
          </div>

          <div>
            <h4 className="footer-heading">Obra</h4>
            <ul className="footer-links">
              <li>
                <Link to="/obras/dibujo">Dibujo</Link>
              </li>
              <li>
                <Link to="/obras/pintura">Pintura</Link>
              </li>
              <li>
                <Link to="/obras/grabado">Grabado</Link>
              </li>
              <li>
                <Link to="/obras/prints">Prints</Link>
              </li>
              <li>
                <Link to="/proyectos/quito-quimera">Quito Quimera</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Mediagua Studio</h4>
            <ul className="footer-links">
              <li>
                <Link to="/mediagua-studio#cursos">Cursos y Talleres</Link>
              </li>
              <li>
                <Link to="/mediagua-studio#inscripcion">Inscripciones</Link>
              </li>
              <li>
                <a href={config.drive_url} target="_blank" rel="noreferrer">
                  DRIVE — Material PDF <ExternalLink size={12} style={{ display: 'inline' }} />
                </a>
              </li>
              <li>
                <Link to="/servicios">Servicios Artísticos</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Contacto</h4>
            <ul className="footer-links">
              <li>
                <a href={`mailto:${config.email_contacto}`}>{config.email_contacto}</a>
              </li>
              <li>
                <a href={config.instagram_url} target="_blank" rel="noreferrer">
                  Instagram (@marpled.art)
                </a>
              </li>
              <li>
                <a href={config.tiktok_url} target="_blank" rel="noreferrer">
                  TikTok (@_marpled.art)
                </a>
              </li>
              <li style={{ marginTop: '0.35rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => window.dispatchEvent(new Event(REPLAY_INTRO_EVENT))}
                  style={{
                    padding: '0.42rem 0.9rem',
                    fontSize: '0.82rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                  }}
                >
                  <Play size={13} style={{ pointerEvents: 'none' }} />
                  <span style={{ pointerEvents: 'none' }}>Ver intro animada</span>
                </button>
              </li>
              <li>
                <Link
                  to="/admin"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--ink-muted)' }}
                >
                  <Lock size={12} /> Panel Admin
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} MarPled (Marco Pilaguano) · Mediagua Studio.</span>
          <span>Sur de Quito, Ecuador</span>
        </div>
      </div>
    </footer>
  );
};
