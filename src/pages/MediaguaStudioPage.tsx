import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  MapPin,
  X,
} from 'lucide-react';
import { FormularioRefuerzoEscolar } from '../components/FormularioRefuerzoEscolar';
import { FormularioTalleresArte } from '../components/FormularioTalleresArte';
import { KineticText } from '../components/KineticText';
import { MediaguaLogo } from '../components/MediaguaLogo';
import { RetratosGallery } from '../components/RetratosGallery';
import { useSiteData } from '../context/SiteDataContext';
import { MEDIAGUA_ESPACIO_IMAGENES } from '../data/mockData';
import { buildWhatsAppUrl, formatUsd } from '../lib/supabase';
import { playBubblePop } from '../utils/uiSound';

function isVideoMedia(url: string): boolean {
  return /\.(mp4|webm|mov)$/i.test(url);
}

export const MediaguaStudioPage: React.FC = () => {
  const { talleres, config } = useSiteData();
  const location = useLocation();

  const orderedTalleres = [
    ...talleres.filter((t) => t.activo),
    ...talleres.filter((t) => !t.activo),
  ];
  const [formTab, setFormTab] = useState<'talleres' | 'refuerzo' | null>(null);
  const [galleryIdx, setGalleryIdx] = useState<number | null>(null);

  const galeriaMediagua =
    config.mediagua_galeria && config.mediagua_galeria.length > 0
      ? config.mediagua_galeria
      : MEDIAGUA_ESPACIO_IMAGENES;

  useEffect(() => {
    if (location.hash) {
      const cleanId = location.hash.replace(/^#/, '').split('?')[0].trim();
      const el = cleanId ? document.getElementById(cleanId) : null;
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
      }
    }
  }, [location.hash]);

  const handleSelectTaller = (tallerId: string, tallerTitulo: string) => {
    const isRefuerzo =
      tallerId.includes('refuerzo') || tallerTitulo.toLowerCase().includes('refuerzo');
    setFormTab(isRefuerzo ? 'refuerzo' : 'talleres');
    const el = document.querySelector('#inscripcion');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="page-shell">
      <div className="container">
        {/* Hero Mediagua Studio: Logo SVG oficial grande y centrado + Historia, Misión y Visión */}
        <section
          id="sobre-el-estudio"
          style={{
            scrollMarginTop: '96px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '1.6rem',
            padding: 'clamp(2.2rem, 5vw, 4rem) clamp(1.5rem, 4vw, 3rem)',
            borderRadius: 'var(--radius-lg)',
            background:
              'radial-gradient(ellipse 70% 55% at 50% 22%, rgba(19, 78, 74, 0.34), rgba(8, 12, 12, 0.94) 75%)',
            border: '1px solid var(--border-petrol)',
            marginBottom: '3rem',
          }}
        >
          {/* Logo SVG original fiel de Identidad sobre sello circular claro para contraste exacto */}
          <div
            style={{
              width: 'clamp(210px, 28vw, 290px)',
              height: 'clamp(210px, 28vw, 290px)',
              borderRadius: '50%',
              background: '#f5f2eb',
              padding: '12px',
              boxShadow: '0 22px 58px rgba(0, 0, 0, 0.72), 0 0 0 2px rgba(46, 163, 153, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
            aria-label="Logo oficial Mediagua Studio"
          >
            <MediaguaLogo style={{ width: '100%', height: '100%' }} />
          </div>

          <div style={{ maxWidth: '72ch' }}>
            <span className="eyebrow">
              <KineticText
                text="Valle del Sur, Sureste de Quito · Refugio Artístico Emergente"
                variant="subtitle"
              />
            </span>
            <h1 className="section-title" style={{ marginTop: '0.55rem' }}>
              <KineticText text="Mediagua Studio" variant="title" />
            </h1>
            <p
              className="section-lead"
              style={{ marginTop: '0.9rem', marginInline: 'auto', lineHeight: 1.75 }}
            >
              Proyecto autogestionado creado por <strong>Marco Pilaguano (MarPled)</strong> en el
              barrio Valle del Sur, al sureste de Quito, en una mediagua construida hace 35 años por
              una familia obrera. Nace como metáfora de refugio artístico para acercar las artes
              plásticas —dibujo, pintura, escultura y tatuaje de autor— a la comunidad mediante
              metodologías accesibles y creativas.
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '0.75rem',
                marginTop: '1.65rem',
              }}
            >
              <a href="#cursos" className="btn btn-primary">
                Ver Cursos y Talleres
              </a>
              <a href="#inscripcion" className="btn btn-outline">
                Formularios de Inscripción
              </a>
            </div>
          </div>

          {/* Misión, Visión y Valores (desde Contexto para IA.pdf) */}
          <div
            style={{
              width: '100%',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.15rem',
              marginTop: '1rem',
              textAlign: 'left',
            }}
          >
            <div
              style={{
                padding: '1.35rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(6, 10, 10, 0.72)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span className="eyebrow" style={{ fontSize: '0.68rem' }}>
                Misión
              </span>
              <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', marginTop: '0.55rem', lineHeight: 1.65 }}>
                Acercar las artes plásticas al público popular mediante cursos y talleres para
                niños, jóvenes y adultos con metodologías accesibles; formar personas en las artes
                visuales desde las bases del dibujo hasta el diseño, y crear piezas de arte de tinta
                sobre la piel comprometidas con la calidad artística y la bioseguridad.
              </p>
            </div>

            <div
              style={{
                padding: '1.35rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(6, 10, 10, 0.72)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span className="eyebrow" style={{ fontSize: '0.68rem' }}>
                Visión
              </span>
              <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', marginTop: '0.55rem', lineHeight: 1.65 }}>
                Consolidarse como un espacio referente de creación y difusión de las artes
                plásticas —especialmente dibujo, pintura, escultura y tatuaje— donde se integren la
                práctica técnica, el pensamiento crítico, la identidad ecuatoriana y la conexión
                social.
              </p>
            </div>

            <div
              style={{
                padding: '1.35rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(6, 10, 10, 0.72)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span className="eyebrow" style={{ fontSize: '0.68rem' }}>
                Valores y Filosofía
              </span>
              <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', marginTop: '0.55rem', lineHeight: 1.65 }}>
                <strong>Creatividad · Inclusión · Disciplina · Experimentación · Comunidad.</strong>{' '}
                Entendemos el arte como un proceso técnico, estético e intelectual colectivo y
                significativo: <em>«No importa si nunca has dibujado. Aquí te acompañamos paso a paso.»</em>
              </p>
            </div>
          </div>
        </section>

        {/* Acceso destacado a DRIVE – Material PDF about ART */}
        <section
          style={{
            padding: '1.65rem 2rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(19, 78, 74, 0.28)',
            border: '1px solid var(--border-petrol)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.25rem',
            marginBottom: '3.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <BookOpen size={28} color="#2ea399" />
            <div>
              <div className="eyebrow" style={{ fontSize: '0.68rem' }}>
                Biblioteca Abierta · Google Drive
              </div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 500, marginTop: '0.15rem' }}>
                DRIVE — Material PDF about ART
              </h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                Libros, manuales de dibujo, teoría del color, anatomía e historia del arte curados
                para estudiantes y artistas.
              </p>
            </div>
          </div>

          <a
            href={config.drive_url}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary"
          >
            Abrir carpeta en Drive <ExternalLink size={16} />
          </a>
        </section>

        {/* Cursos y Talleres (3 modalidades principales: Permanentes, Vacacional y Refuerzo Escolar) */}
        <section id="cursos" style={{ scrollMarginTop: '96px', marginBottom: '4rem' }}>
          <span className="eyebrow">
            <KineticText text="Formación Artística" variant="subtitle" />
          </span>
          <h2 className="section-title" style={{ marginTop: '0.45rem', marginBottom: '2rem' }}>
            <KineticText text="Cursos y Talleres" variant="title" />
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.75rem',
            }}
          >
            {orderedTalleres.map((taller) => {
              const esVigente = taller.activo;
              return (
              <article
                key={taller.id}
                style={{
                  borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden',
                  background: 'rgba(12, 18, 18, 0.85)',
                  border: esVigente
                    ? '1px solid var(--border-subtle)'
                    : '1px solid rgba(245, 242, 235, 0.1)',
                  opacity: esVigente ? 1 : 0.86,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {taller.imagen && (
                  <div style={{ position: 'relative', aspectRatio: '16 / 10', overflow: 'hidden', background: '#050505' }}>
                    <img
                      src={taller.imagen}
                      alt={taller.titulo}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        filter: esVigente ? 'none' : 'saturate(0.65) brightness(0.85)',
                      }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        top: '0.75rem',
                        left: '0.75rem',
                        padding: '0.32rem 0.72rem',
                        borderRadius: '999px',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        letterSpacing: '0.03em',
                        backdropFilter: 'blur(8px)',
                        background: esVigente
                          ? 'rgba(15, 61, 62, 0.88)'
                          : 'rgba(30, 26, 22, 0.88)',
                        color: esVigente ? '#9be8e0' : '#f3c68a',
                        border: esVigente
                          ? '1px solid rgba(46, 163, 153, 0.55)'
                          : '1px solid rgba(243, 198, 138, 0.45)',
                      }}
                    >
                      {esVigente ? 'Vigente · Abierto' : 'No vigente · Próxima temporada'}
                    </span>
                  </div>
                )}

                <div
                  style={{
                    padding: '1.5rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.9rem',
                    flex: 1,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    {esVigente ? (
                      <span className="badge badge-disponible">
                        {taller.cupos_disponibles} cupos disponibles
                      </span>
                    ) : (
                      <span
                        className="badge"
                        style={{
                          background: 'rgba(243, 198, 138, 0.14)',
                          color: '#f3c68a',
                          border: '1px solid rgba(243, 198, 138, 0.35)',
                        }}
                      >
                        No vigente · Fuera de temporada
                      </span>
                    )}
                    <span style={{ fontWeight: 600, color: '#9be8e0' }}>
                      {formatUsd(taller.precio)}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.3rem', fontWeight: 500 }}>
                    <KineticText text={taller.titulo} variant="subtitle" />
                  </h3>
                  <p style={{ fontSize: '0.91rem', color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
                    {taller.descripcion}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                      fontSize: '0.84rem',
                      color: 'var(--ink-secondary)',
                      padding: '0.9rem 0',
                      borderTop: '1px solid rgba(245, 242, 235, 0.08)',
                      borderBottom: '1px solid rgba(245, 242, 235, 0.08)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Calendar size={15} color="#2ea399" /> <span>{taller.fechas}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Clock size={15} color="#2ea399" /> <span>{taller.horario}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <MapPin size={15} color="#2ea399" />{' '}
                      <span>{taller.modalidad || 'Presencial — Mediagua Studio'}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: 'auto' }}>
                    {esVigente ? (
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ flex: 1 }}
                        onClick={() => handleSelectTaller(taller.id, taller.titulo)}
                      >
                        Inscribirme
                      </button>
                    ) : (
                      <a
                        href={buildWhatsAppUrl(
                          config.whatsapp_numero,
                          `Hola Mediagua Studio, vi el taller "${taller.titulo}" (actualmente no vigente) y quisiera saber cuándo abre la próxima temporada.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline"
                        style={{ flex: 1, borderColor: 'rgba(243, 198, 138, 0.4)', color: '#f3c68a' }}
                      >
                        Consultar próxima fecha
                      </a>
                    )}
                    {taller.brochure_url && (
                      <a
                        href={taller.brochure_url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline"
                      >
                        <FileText size={16} /> Brochure
                      </a>
                    )}
                  </div>
                </div>
              </article>
              );
            })}
          </div>
        </section>

        {/* Formularios de Inscripción separados por modalidad */}
        <section
          id="inscripcion"
          style={{
            scrollMarginTop: '96px',
            padding: 'clamp(1.75rem, 4vw, 3rem)',
            borderRadius: 'var(--radius-lg)',
            background: 'rgba(10, 16, 16, 0.88)',
            border: '1px solid var(--border-petrol)',
            marginBottom: '4rem',
          }}
        >
          <div style={{ marginBottom: '2rem' }}>
            <span className="eyebrow">
              <KineticText text="Registro en Línea · Mediagua Studio" variant="subtitle" />
            </span>
            <h2
              className="section-title"
              style={{ marginTop: '0.45rem', fontSize: 'clamp(1.7rem, 3vw, 2.5rem)' }}
            >
              <KineticText text="Formularios de Inscripción" variant="title" />
            </h2>
            <p style={{ color: 'var(--ink-secondary)', marginTop: '0.6rem', maxWidth: '68ch' }}>
              Cada modalidad cuenta con su propio formulario desplegable paso a paso. Toca el botón
              de la modalidad que te interesa para abrirlo:
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.35rem' }}>
              <button
                type="button"
                className={`form-toggle-pill ${formTab === 'talleres' ? 'active' : ''}`}
                aria-expanded={formTab === 'talleres'}
                onClick={() => {
                  playBubblePop('soft');
                  setFormTab((prev) => (prev === 'talleres' ? null : 'talleres'));
                }}
              >
                <span>Talleres Artísticos de Dibujo y Pintura</span>
                <ChevronDown size={17} className="form-toggle-chevron" />
              </button>
              <button
                type="button"
                className={`form-toggle-pill ${formTab === 'refuerzo' ? 'active' : ''}`}
                aria-expanded={formTab === 'refuerzo'}
                onClick={() => {
                  playBubblePop('soft');
                  setFormTab((prev) => (prev === 'refuerzo' ? null : 'refuerzo'));
                }}
              >
                <span>Refuerzo Escolar Mediante el Arte (4–12 años)</span>
                <ChevronDown size={17} className="form-toggle-chevron" />
              </button>
            </div>

            <div style={{ marginTop: '0.9rem' }}>
              <a
                href="/assets/mediagua-studio/talleres-y-cursos/Reglamento de Participación y T&C.pdf"
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  color: '#9be8e0',
                  fontSize: '0.84rem',
                }}
              >
                <FileText size={14} /> Leer Reglamento de Participación y Términos (PDF)
              </a>
            </div>
          </div>

          {formTab === 'refuerzo' && (
            <div className="wizard-progressive-block">
              <FormularioRefuerzoEscolar />
            </div>
          )}
          {formTab === 'talleres' && (
            <div className="wizard-progressive-block">
              <FormularioTalleresArte />
            </div>
          )}
          {formTab === null && (
            <p
              style={{
                fontSize: '0.9rem',
                color: 'var(--ink-muted)',
                padding: '1rem 1.2rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px dashed var(--border-subtle)',
                background: 'rgba(245, 242, 235, 0.02)',
              }}
            >
              Selecciona uno de los botones de arriba para desplegar el formulario de inscripción
              correspondiente.
            </p>
          )}
        </section>

        {/* Galería interactiva destacada (automática, con flechas, swipe y zoom) */}
        <section>
          <span className="eyebrow">
            <KineticText text="El Espacio y Los Talleres" variant="subtitle" />
          </span>
          <h2 style={{ fontSize: '1.7rem', fontWeight: 400, marginTop: '0.4rem', marginBottom: '0.5rem' }}>
            <KineticText
              text={`Galería de Mediagua Studio (${galeriaMediagua.length} registros)`}
              variant="title"
            />
          </h2>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem', marginBottom: '1.35rem' }}>
            Recorre las fotografías y videos del estudio de forma automática, con las flechas o
            haciendo clic en la imagen principal para ampliarla.
          </p>

          <RetratosGallery
            imagenes={galeriaMediagua}
            label="Mediagua Studio"
            onOpenLightbox={(url) => {
              const found = galeriaMediagua.indexOf(url);
              setGalleryIdx(found >= 0 ? found : 0);
            }}
          />
        </section>
      </div>

      {/* Lightbox interactivo uno por uno */}
      {galleryIdx !== null && galeriaMediagua[galleryIdx] && (
        <div className="modal-backdrop" onClick={() => setGalleryIdx(null)}>
          <div
            style={{
              position: 'relative',
              maxWidth: '92vw',
              maxHeight: '90vh',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="btn btn-outline"
              onClick={() =>
                setGalleryIdx((prev) =>
                  prev !== null
                    ? (prev - 1 + galeriaMediagua.length) % galeriaMediagua.length
                    : 0
                )
              }
              aria-label="Anterior"
              style={{ padding: '0.7rem' }}
            >
              <ChevronLeft size={22} />
            </button>

            <div style={{ position: 'relative' }}>
              <div
                style={{
                  position: 'absolute',
                  top: '-3rem',
                  left: 0,
                  right: 0,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                  Mediagua Studio · {galleryIdx + 1} / {galeriaMediagua.length}
                </span>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setGalleryIdx(null)}
                  style={{ padding: '0.45rem 0.9rem' }}
                >
                  <X size={18} /> Cerrar
                </button>
              </div>

              {isVideoMedia(galeriaMediagua[galleryIdx]) ? (
                <video
                  src={galeriaMediagua[galleryIdx]}
                  controls
                  autoPlay
                  playsInline
                  style={{
                    maxWidth: '80vw',
                    maxHeight: '82vh',
                    borderRadius: 'var(--radius-md)',
                    background: '#000',
                  }}
                />
              ) : (
                <img
                  src={galeriaMediagua[galleryIdx]}
                  alt={`Mediagua Studio ${galleryIdx + 1}`}
                  style={{
                    maxWidth: '80vw',
                    maxHeight: '82vh',
                    objectFit: 'contain',
                    borderRadius: 'var(--radius-md)',
                  }}
                />
              )}
            </div>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() =>
                setGalleryIdx((prev) =>
                  prev !== null ? (prev + 1) % galeriaMediagua.length : 0
                )
              }
              aria-label="Siguiente"
              style={{ padding: '0.7rem' }}
            >
              <ChevronRight size={22} />
            </button>
          </div>
        </div>
      )}
    </main>
  );
};
