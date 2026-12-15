import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Folder,
  FolderOpen,
  Layers,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { KineticText } from '../components/KineticText';
import './ProyectosPage.css';

function isVideoMedia(url: string): boolean {
  return /\.(mp4|webm|mov)$/i.test(url);
}

export const ProyectosPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const { proyectos } = useSiteData();
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [selectedDisciplinaSlug, setSelectedDisciplinaSlug] = useState<string>('todas');
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPlayingBg, setIsPlayingBg] = useState(true);

  const activeProyecto =
    (slug ? proyectos.find((p) => p.slug === slug) : proyectos[0]) || proyectos[0];

  const disciplinas = useMemo(
    () => (activeProyecto?.disciplinas && activeProyecto.disciplinas.length > 0 ? activeProyecto.disciplinas : []),
    [activeProyecto]
  );

  // Reiniciar selección de disciplina y slide cuando cambia de proyecto
  useEffect(() => {
    setSlideIndex(0);
    if (disciplinas.length > 0) {
      setSelectedDisciplinaSlug(disciplinas[0].slug);
    } else {
      setSelectedDisciplinaSlug('todas');
    }
  }, [activeProyecto?.slug, disciplinas]);

  // Pool de imágenes alternantes para el fondo de la cabecera del proyecto
  const stageImages = useMemo(() => {
    if (!activeProyecto) return [];
    const base = activeProyecto.imagenes || [];
    if (base.length > 0) return base;
    return disciplinas.flatMap((d) => d.imagenes).slice(0, 8);
  }, [activeProyecto, disciplinas]);

  // Alternancia continua y suave de obras en el fondo
  useEffect(() => {
    if (!isPlayingBg || stageImages.length <= 1) return;
    const interval = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % stageImages.length);
    }, 4200);
    return () => window.clearInterval(interval);
  }, [isPlayingBg, stageImages.length]);

  if (!activeProyecto) {
    return (
      <main className="page-shell">
        <div className="container">
          <h1 className="section-title">Proyectos</h1>
          <p className="section-lead" style={{ marginTop: '1rem' }}>
            Aún no hay proyectos curatoriales publicados.
          </p>
        </div>
      </main>
    );
  }

  const paragraphs = activeProyecto.descripcion
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const activeDisciplina =
    selectedDisciplinaSlug !== 'todas'
      ? disciplinas.find((d) => d.slug === selectedDisciplinaSlug) || null
      : null;

  const displayedImages = activeDisciplina
    ? activeDisciplina.imagenes
    : disciplinas.length > 0
    ? Array.from(new Set(disciplinas.flatMap((d) => d.imagenes)))
    : activeProyecto.imagenes;

  return (
    <main className="page-shell">
      <div className="container">
        <span className="eyebrow">
          <KineticText text="Archivo Curatorial" variant="subtitle" />
        </span>
        <h1 className="section-title" style={{ marginTop: '0.55rem' }}>
          <KineticText text="Proyectos" variant="title" />
        </h1>

        {/* Selector escalable de proyectos desde Supabase */}
        <nav
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.65rem',
            marginTop: '1.5rem',
            marginBottom: '2.25rem',
          }}
          aria-label="Seleccionar proyecto"
        >
          {proyectos.map((proj) => (
            <Link
              key={proj.id}
              to={`/proyectos/${proj.slug}`}
              className={`filter-pill ${proj.slug === activeProyecto.slug ? 'active' : ''}`}
            >
              {proj.titulo} ({proj.anio})
            </Link>
          ))}
        </nav>

        {/* 1. CABECERA / ESCENA PRINCIPAL CON OBRAS ALTERNÁNDOSE DE FONDO */}
        <section className="proyecto-stage" aria-label={`Escena visual de ${activeProyecto.titulo}`}>
          <div className="proyecto-stage-bg" aria-hidden="true">
            {stageImages.map((imgUrl, idx) => (
              <img
                key={`${imgUrl}-${idx}`}
                src={imgUrl}
                alt=""
                className={`proyecto-stage-slide ${idx === slideIndex ? 'active' : ''}`}
              />
            ))}
          </div>
          <div className="proyecto-stage-scrim" aria-hidden="true" />

          {stageImages.length > 1 && (
            <div className="proyecto-stage-controls">
              <button
                type="button"
                onClick={() => setIsPlayingBg((p) => !p)}
                aria-label={isPlayingBg ? 'Pausar alternancia de fondo' : 'Reanudar alternancia de fondo'}
                style={{ color: 'var(--ink-primary)', display: 'inline-flex', padding: '0.15rem' }}
              >
                {isPlayingBg ? <Pause size={13} /> : <Play size={13} />}
              </button>
              {stageImages.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`stage-dot ${idx === slideIndex ? 'active' : ''}`}
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`Mostrar obra de fondo ${idx + 1}`}
                />
              ))}
            </div>
          )}

          <div className="proyecto-stage-content">
            <div style={{ maxWidth: '64ch' }}>
              <span className="eyebrow">{activeProyecto.anio}</span>
              <h2
                style={{
                  fontSize: 'clamp(2rem, 4.2vw, 3.35rem)',
                  fontWeight: 300,
                  marginTop: '0.4rem',
                  lineHeight: 1.08,
                }}
              >
                <KineticText text={activeProyecto.titulo} variant="title" />
              </h2>
              <p
                style={{
                  color: '#c8faf4',
                  fontSize: '1.05rem',
                  marginTop: '0.65rem',
                  fontWeight: 400,
                }}
              >
                <KineticText text={activeProyecto.subtitulo} variant="subtitle" />
              </p>
            </div>
          </div>
        </section>

        {/* 2. TEXTO EXPLICATIVO EDITABLE DEBAJO DE LA ESCENA */}
        <section className="proyecto-editorial-box" aria-label="Texto conceptual del proyecto">
          <span className="eyebrow">
            <KineticText text="Texto Conceptual" variant="subtitle" />
          </span>
          {paragraphs.map((text, idx) => (
            <p
              key={idx}
              style={{
                color: idx === 0 ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                fontSize: idx === 0 ? '1.08rem' : '0.98rem',
                lineHeight: 1.82,
                fontWeight: idx === 0 ? 400 : 300,
              }}
            >
              {text}
            </p>
          ))}
        </section>

        {/* 3. DISTRIBUCIÓN CON LATERAL DE SUBCARPETAS POR DISCIPLINA + GALERÍA */}
        {disciplinas.length > 0 ? (
          <div className="proyecto-body-layout">
            <aside className="proyecto-sidebar" aria-label="Disciplinas del proyecto">
              <div className="sidebar-heading">Subcarpetas por Disciplina</div>

              {disciplinas.map((disc) => {
                const isActive = selectedDisciplinaSlug === disc.slug;
                return (
                  <button
                    key={disc.slug}
                    type="button"
                    className={`folder-btn ${isActive ? 'active' : ''}`}
                    onClick={() => setSelectedDisciplinaSlug(disc.slug)}
                  >
                    <span className="folder-btn-left">
                      {isActive ? (
                        <FolderOpen size={17} color="#2ea399" style={{ flexShrink: 0 }} />
                      ) : (
                        <Folder size={17} style={{ flexShrink: 0 }} />
                      )}
                      <span>{disc.nombre}</span>
                    </span>
                    <span className="folder-count">{disc.imagenes.length}</span>
                  </button>
                );
              })}

              <button
                type="button"
                className={`folder-btn ${selectedDisciplinaSlug === 'todas' ? 'active' : ''}`}
                onClick={() => setSelectedDisciplinaSlug('todas')}
                style={{ marginTop: '0.35rem', borderTop: '1px solid rgba(245,242,235,0.08)' }}
              >
                <span className="folder-btn-left">
                  <Layers size={16} style={{ flexShrink: 0 }} />
                  <span>Todas las disciplinas</span>
                </span>
                <span className="folder-count">
                  {Array.from(new Set(disciplinas.flatMap((d) => d.imagenes))).length}
                </span>
              </button>
            </aside>

            <div>
              {activeDisciplina ? (
                <div className="disciplina-header">
                  <span className="eyebrow">
                    <KineticText
                      text={`Disciplina · ${activeProyecto.titulo}`}
                      variant="subtitle"
                    />
                  </span>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 400, marginTop: '0.3rem' }}>
                    <KineticText text={activeDisciplina.nombre} variant="subtitle" />
                  </h3>
                  {activeDisciplina.descripcion && (
                    <p
                      style={{
                        color: 'var(--ink-secondary)',
                        fontSize: '0.94rem',
                        marginTop: '0.45rem',
                        lineHeight: 1.7,
                      }}
                    >
                      {activeDisciplina.descripcion}
                    </p>
                  )}
                </div>
              ) : (
                <h3
                  style={{
                    fontSize: '0.8rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.2em',
                    color: 'var(--petrol-glow)',
                    marginBottom: '1.25rem',
                  }}
                >
                  Archivo completo del proyecto ({displayedImages.length} piezas)
                </h3>
              )}

              <div className="proyecto-gallery-grid">
                {displayedImages.map((mediaUrl, idx) => (
                  <button
                    key={`${mediaUrl}-${idx}`}
                    type="button"
                    className="proyecto-gallery-card"
                    onClick={() => setLightboxIdx(idx)}
                    style={{ position: 'relative' }}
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
                        alt={`${activeProyecto.titulo} — ${activeDisciplina?.nombre || 'Archivo'} ${idx + 1}`}
                        loading="lazy"
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <h3
              style={{
                fontSize: '0.8rem',
                textTransform: 'uppercase',
                letterSpacing: '0.2em',
                color: 'var(--petrol-glow)',
                marginBottom: '1.25rem',
              }}
            >
              Galería de Proceso y Registro ({displayedImages.length} piezas)
            </h3>

            <div className="proyecto-gallery-grid">
              {displayedImages.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  className="proyecto-gallery-card"
                  onClick={() => setLightboxIdx(idx)}
                >
                  <img
                    src={imgUrl}
                    alt={`${activeProyecto.titulo} registro ${idx + 1}`}
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {lightboxIdx !== null && displayedImages[lightboxIdx] && (
        <div className="modal-backdrop" onClick={() => setLightboxIdx(null)}>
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
            {displayedImages.length > 1 && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() =>
                  setLightboxIdx(
                    (prev) =>
                      prev !== null
                        ? (prev - 1 + displayedImages.length) % displayedImages.length
                        : 0
                  )
                }
                aria-label="Foto anterior"
                style={{ padding: '0.7rem' }}
              >
                <ChevronLeft size={22} />
              </button>
            )}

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
                  {activeDisciplina?.nombre || activeProyecto.titulo} · {lightboxIdx + 1} /{' '}
                  {displayedImages.length}
                </span>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setLightboxIdx(null)}
                  style={{ padding: '0.45rem 0.9rem' }}
                >
                  <X size={18} /> Cerrar
                </button>
              </div>
              {isVideoMedia(displayedImages[lightboxIdx]) ? (
                <video
                  src={displayedImages[lightboxIdx]}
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
                  src={displayedImages[lightboxIdx]}
                  alt={`${activeProyecto.titulo} pieza ${lightboxIdx + 1}`}
                  style={{
                    maxWidth: '80vw',
                    maxHeight: '82vh',
                    objectFit: 'contain',
                    borderRadius: 'var(--radius-md)',
                  }}
                />
              )}
            </div>

            {displayedImages.length > 1 && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() =>
                  setLightboxIdx((prev) =>
                    prev !== null ? (prev + 1) % displayedImages.length : 0
                  )
                }
                aria-label="Foto siguiente"
                style={{ padding: '0.7rem' }}
              >
                <ChevronRight size={22} />
              </button>
            )}
          </div>
        </div>
      )}
    </main>
  );
};
