import React from 'react';
import { FileDown, Instagram, Mail, MapPin, MessageCircle } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { buildWhatsAppUrl } from '../lib/supabase';
import { KineticText } from '../components/KineticText';

const TikTokIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

export const BiografiaPage: React.FC = () => {
  const { config } = useSiteData();
  const paragraphs = config.biografia_texto
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const waUrl = buildWhatsAppUrl(
    config.whatsapp_numero,
    'Hola MarPled, vi tu biografía en tu página web y me gustaría ponerme en contacto contigo.'
  );

  return (
    <main className="page-shell">
      <div className="container">
        <span className="eyebrow">
          <KineticText text="Perfil Artístico" variant="subtitle" />
        </span>
        <h1 className="section-title" style={{ marginTop: '0.55rem', marginBottom: '2.5rem' }}>
          <KineticText text="Marco Pilaguano (MarPled)" variant="title" />
        </h1>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 0.85fr) minmax(0, 1.35fr)',
            gap: 'clamp(2rem, 5vw, 4.5rem)',
            alignItems: 'start',
          }}
          className="bio-grid"
        >
          {/* Retrato + Datos rápidos */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div
              style={{
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                border: '1px solid var(--border-petrol)',
                background: '#050505',
              }}
            >
              <img
                src="/assets/biografia/retrato-marco.png"
                alt="Marco Pilaguano — MarPled"
                style={{ width: '100%', height: 'auto', objectFit: 'cover' }}
              />
            </div>

            <div
              style={{
                padding: '1.35rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(15, 61, 62, 0.2)',
                border: '1px solid var(--border-petrol)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.92rem' }}>
                <MapPin size={17} color="#2ea399" />
                <span>Sur de Quito, Ecuador</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.92rem' }}>
                <Mail size={17} color="#2ea399" />
                <a href={`mailto:${config.email_contacto}`}>{config.email_contacto}</a>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '0.5rem' }}>
                <a
                  href={config.instagram_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                >
                  <Instagram size={17} /> Instagram
                </a>
                <a
                  href={config.tiktok_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                >
                  <TikTokIcon size={16} /> TikTok
                </a>
              </div>

              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary"
                style={{ width: '100%' }}
              >
                <MessageCircle size={17} /> Escribir por WhatsApp
              </a>
            </div>
          </div>

          {/* Biografía editorial + Trayectoria */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  style={{
                    fontSize: idx === 0 ? '1.12rem' : '1rem',
                    lineHeight: 1.8,
                    color: idx === 0 ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    fontWeight: idx === 0 ? 400 : 300,
                  }}
                >
                  {p}
                </p>
              ))}
            </div>

            {/* Formación y Exposiciones */}
            <div
              style={{
                padding: '1.75rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(12, 18, 18, 0.8)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span className="eyebrow">
                <KineticText text="Formación & Hitos" variant="subtitle" />
              </span>
              <ul
                style={{
                  listStyle: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                  marginTop: '1.2rem',
                }}
              >
                {[
                  {
                    year: '2026',
                    title: 'Fundación de Mediagua Studio',
                    detail:
                      'Estudio independiente de creación, tatuaje de autor y educación artística en el sur de Quito.',
                  },
                  {
                    year: '2023',
                    title: 'Proyecto Quito Quimera',
                    detail:
                      'Investigación artística sobre paisaje urbano y centro-periferia con grabado, cerámica e intervenciones gráficas en paradas de transporte público.',
                  },
                  {
                    year: '2022',
                    title: 'Exposición Colectiva "Atmósferas"',
                    detail:
                      'Casa Museo Eduardo Kingman — Instalación de grabados ensamblados en una cinta de Möbius.',
                  },
                  {
                    year: 'UCE',
                    title: 'Licenciatura en Artes Plásticas',
                    detail: 'Universidad Central del Ecuador, Quito.',
                  },
                ].map((item) => (
                  <li
                    key={item.title}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '70px 1fr',
                      gap: '1rem',
                      paddingBottom: '0.9rem',
                      borderBottom: '1px solid rgba(245, 242, 235, 0.08)',
                    }}
                  >
                    <span style={{ color: 'var(--petrol-glow)', fontWeight: 600, fontSize: '0.88rem' }}>
                      {item.year}
                    </span>
                    <div>
                      <div style={{ fontWeight: 500 }}>{item.title}</div>
                      <div style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                        {item.detail}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Portafolios descargables */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
              <a
                href="/assets/biografia/PORTAFOLIO MARPLED_compressed.pdf"
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline"
              >
                <FileDown size={17} /> Portafolio Artístico (PDF)
              </a>
              <a
                href="/assets/biografia/Marpled Portafolio de Arte Urbano NEW.pdf"
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline"
              >
                <FileDown size={17} /> Portafolio Arte Urbano (PDF)
              </a>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 860px) {
          .bio-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </main>
  );
};
