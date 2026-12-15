import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { HelixGallery } from '../components/HelixGallery';
import { KineticText } from '../components/KineticText';
import { useSiteData } from '../context/SiteDataContext';

export const HomePage: React.FC = () => {
  const { config, obras } = useSiteData();
  const paragraphs = config.statement_texto
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const disponiblesCount = obras.filter((o) => o.estado === 'disponible').length;

  return (
    <main>
      {/* A. Escena 3D en Espiral Infinita */}
      <HelixGallery />

      {/* B. Módulo de Statement */}
      <section
        id="statement"
        style={{
          position: 'relative',
          background:
            'linear-gradient(180deg, #000000 0%, #091717 38%, #0f3d3e 100%)',
          padding: 'clamp(4.5rem, 9vw, 8.5rem) 0',
          borderTop: '1px solid rgba(245, 242, 235, 0.08)',
        }}
      >
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 0.85fr) minmax(0, 1.55fr)',
              gap: 'clamp(2rem, 5vw, 5rem)',
              alignItems: 'start',
            }}
            className="statement-grid"
          >
            <div>
              <span className="eyebrow">
                <KineticText text="Statement" variant="subtitle" />
              </span>
              <h2
                className="section-title"
                style={{ marginTop: '0.85rem', marginBottom: '1.25rem' }}
              >
                <KineticText
                  text="Surrealismo social desde el sur de Quito."
                  variant="title"
                />
              </h2>
              <p style={{ color: 'var(--ink-secondary)', fontSize: '0.94rem' }}>
                <KineticText
                  text="Pintura, dibujo, grabado, fotomontaje e intervenciones urbanas en diálogo con la memoria, el territorio y la condición humana."
                  variant="subtitle"
                />
              </p>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  marginTop: '2rem',
                }}
              >
                <Link to="/obras" className="btn btn-primary">
                  Explorar Obras ({disponiblesCount}) <ArrowUpRight size={16} />
                </Link>
                <Link to="/mediagua-studio" className="btn btn-outline">
                  Mediagua Studio
                </Link>
              </div>
            </div>

            <div
              style={{
                background: 'rgba(8, 12, 12, 0.56)',
                backdropFilter: 'blur(14px)',
                border: '1px solid rgba(245, 242, 235, 0.14)',
                borderRadius: 'var(--radius-lg)',
                padding: 'clamp(1.75rem, 4vw, 3.2rem)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.35rem',
              }}
            >
              {paragraphs.map((paragraph, index) => (
                <p
                  key={index}
                  style={{
                    fontSize: index === 0 ? 'clamp(1.06rem, 1.5vw, 1.22rem)' : '1rem',
                    lineHeight: 1.78,
                    color: index === 0 ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    fontWeight: index === 0 ? 400 : 300,
                  }}
                >
                  {paragraph}
                </p>
              ))}
              <div
                style={{
                  marginTop: '0.75rem',
                  paddingTop: '1.25rem',
                  borderTop: '1px solid rgba(245, 242, 235, 0.12)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  fontSize: '0.85rem',
                  color: 'var(--ink-muted)',
                }}
              >
                <span>— Marco Pilaguano (MarPled)</span>
                <span>Quito, Ecuador</span>
              </div>
            </div>
          </div>

          {/* Accesos Curatoriales Rápidos */}
          <div
            style={{
              marginTop: 'clamp(3.5rem, 7vw, 6rem)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {[
              {
                eyebrow: 'Catálogo',
                title: 'Obras Disponibles',
                desc: 'Dibujo, Pintura y Grabado en ediciones únicas y seriadas.',
                to: '/obras',
              },
              {
                eyebrow: 'Investigación',
                title: 'Quito Quimera',
                desc: 'Grabado, cerámica territorial e intervenciones urbanas en el sur de Quito.',
                to: '/proyectos/quito-quimera',
              },
              {
                eyebrow: 'Encargos',
                title: 'Servicios Artísticos',
                desc: 'Murales, retratos por encargo, tatuajes personalizados y digitalización VHS.',
                to: '/servicios',
              },
              {
                eyebrow: 'Taller Independiente',
                title: 'Mediagua Studio',
                desc: 'Cursos y talleres presenciales, inscripciones y biblioteca PDF de arte.',
                to: '/mediagua-studio',
              },
            ].map((card) => (
              <Link
                key={card.to}
                to={card.to}
                style={{
                  padding: '1.5rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(6, 10, 10, 0.62)',
                  border: '1px solid rgba(245, 242, 235, 0.12)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                  transition: 'transform 0.22s ease, border-color 0.22s ease',
                }}
              >
                <span className="eyebrow" style={{ fontSize: '0.68rem' }}>
                  {card.eyebrow}
                </span>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '1.15rem',
                    fontWeight: 500,
                  }}
                >
                  <KineticText text={card.title} variant="subtitle" />
                  <ArrowUpRight size={17} color="var(--petrol-glow)" />
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                  {card.desc}
                </p>
              </Link>
            ))}
          </div>
        </div>

        <style>{`
          @media (max-width: 900px) {
            .statement-grid {
              grid-template-columns: 1fr !important;
            }
          }
        `}</style>
      </section>
    </main>
  );
};
