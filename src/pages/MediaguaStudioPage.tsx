import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Film,
  MapPin,
  X,
} from 'lucide-react';
import { FormularioRefuerzoEscolar } from '../components/FormularioRefuerzoEscolar';
import { FormularioTalleresArte } from '../components/FormularioTalleresArte';
import { KineticText } from '../components/KineticText';
import { useSiteData } from '../context/SiteDataContext';
import { MEDIAGUA_ESPACIO_IMAGENES } from '../data/mockData';
import { formatUsd } from '../lib/supabase';

function isVideoMedia(url: string): boolean {
  return /\.(mp4|webm|mov)$/i.test(url);
}

export const MediaguaStudioPage: React.FC = () => {
  const { talleres, config } = useSiteData();
  const location = useLocation();

  const activeTalleres = talleres.filter((t) => t.activo);
  const [formTab, setFormTab] = useState<'talleres' | 'refuerzo'>('talleres');
  const [galleryIdx, setGalleryIdx] = useState<number | null>(null);

  useEffect(() => {
    if (location.hash) {
      const el = document.querySelector(location.hash);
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
          style={{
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
          {/* Logo SVG original sin alterar desde /assets/identidad/logo-mediaguastudio.svg */}
          <img
            src="/assets/identidad/logo-mediaguastudio.svg"
            alt="Logo oficial Mediagua Studio"
            style={{
              width: 'clamp(230px, 30vw, 320px)',
              height: 'auto',
              objectFit: 'contain',
              display: 'block',
            }}
          />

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
            {activeTalleres.map((taller) => (
              <article
                key={taller.id}
                style={{
                  borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden',
                  background: 'rgba(12, 18, 18, 0.85)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {taller.imagen && (
                  <div style={{ aspectRatio: '16 / 10', overflow: 'hidden', background: '#050505' }}>
                    <img
                      src={taller.imagen}
                      alt={taller.titulo}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                    <span className="badge badge-disponible">
                      {taller.cupos_disponibles} cupos disponibles
                    </span>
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
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      onClick={() => handleSelectTaller(taller.id, taller.titulo)}
                    >
                      Inscribirme
                    </button>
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
            ))}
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
              Cada modalidad cuenta con su propio formulario independiente. Selecciona la modalidad
              que deseas cursar:
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '1.35rem' }}>
              <button
                type="button"
                className={`filter-pill ${formTab === 'talleres' ? 'active' : ''}`}
                onClick={() => setFormTab('talleres')}
              >
                Talleres Artísticos de Dibujo y Pintura
              </button>
              <button
                type="button"
                className={`filter-pill ${formTab === 'refuerzo' ? 'active' : ''}`}
                onClick={() => setFormTab('refuerzo')}
              >
                Refuerzo Escolar Mediante el Arte (4–12 años)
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

          {formTab === 'refuerzo' ? (
            <FormularioRefuerzoEscolar />
          ) : (
            <FormularioTalleresArte />
          )}
        </section>

        {/* Galería interactiva completa del espacio y talleres (abrir uno por uno) */}
        <section>
          <span className="eyebrow">
            <KineticText text="El Espacio y Los Talleres" variant="subtitle" />
          </span>
          <h2 style={{ fontSize: '1.7rem', fontWeight: 400, marginTop: '0.4rem', marginBottom: '0.5rem' }}>
            <KineticText
              text={`Galería de Mediagua Studio (${MEDIAGUA_ESPACIO_IMAGENES.length} registros)`}
              variant="title"
            />
          </h2>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem', marginBottom: '1.35rem' }}>
            Haz clic en cualquier fotografía o video para abrir la galería y recorrerla uno por uno.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: '1rem',
            }}
          >
            {MEDIAGUA_ESPACIO_IMAGENES.map((mediaUrl, i) => (
              <button
                key={`${mediaUrl}-${i}`}
                type="button"
                onClick={() => setGalleryIdx(i)}
                style={{
                  position: 'relative',
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                  border: '1px solid var(--border-subtle)',
                  aspectRatio: '4 / 3',
                  background: '#050505',
                  padding: 0,
                }}
              >
                {isVideoMedia(mediaUrl) ? (
                  <>
                    <video
                      src={mediaUrl}
                      muted
                      playsInline
                      preload="metadata"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <span
                      className="badge badge-disponible"
                      style={{ position: 'absolute', bottom: '0.6rem', left: '0.6rem' }}
                    >
                      <Film size={12} /> Video
                    </span>
                  </>
                ) : (
                  <img
                    src={mediaUrl}
                    alt={`Mediagua Studio registro ${i + 1}`}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                )}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Lightbox interactivo uno por uno */}
      {galleryIdx !== null && MEDIAGUA_ESPACIO_IMAGENES[galleryIdx] && (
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
                    ? (prev - 1 + MEDIAGUA_ESPACIO_IMAGENES.length) %
                      MEDIAGUA_ESPACIO_IMAGENES.length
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
                  Mediagua Studio · {galleryIdx + 1} / {MEDIAGUA_ESPACIO_IMAGENES.length}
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

              {isVideoMedia(MEDIAGUA_ESPACIO_IMAGENES[galleryIdx]) ? (
                <video
                  src={MEDIAGUA_ESPACIO_IMAGENES[galleryIdx]}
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
                  src={MEDIAGUA_ESPACIO_IMAGENES[galleryIdx]}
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
                  prev !== null ? (prev + 1) % MEDIAGUA_ESPACIO_IMAGENES.length : 0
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
