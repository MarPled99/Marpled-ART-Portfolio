import React, { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  Film,
  Loader2,
  MessageCircle,
  RefreshCw,
  X,
} from 'lucide-react';
import { CotizadorMurales } from '../components/CotizadorMurales';
import { CotizadorRetratos } from '../components/CotizadorRetratos';
import { RetratosGallery } from '../components/RetratosGallery';
import { KineticText } from '../components/KineticText';
import { useSiteData } from '../context/SiteDataContext';
import { buildWhatsAppUrl } from '../lib/supabase';
import { fetchServiciosFromSupabase } from '../services/supabaseService';
import { Servicio } from '../types/database';

function isVideoMedia(url: string): boolean {
  return /\.(mp4|webm|mov)$/i.test(url);
}

export const ServiciosPage: React.FC = () => {
  const { servicios: fallbackServicios, config } = useSiteData();
  const location = useLocation();
  const [servicios, setServicios] = useState<Servicio[]>(fallbackServicios);
  const [loadingServicios, setLoadingServicios] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  const loadServicios = useCallback(async () => {
    setLoadingServicios(true);
    setFetchError(null);
    const result = await fetchServiciosFromSupabase(true);
    setServicios(result.data);
    setFetchError(result.error);
    setLoadingServicios(false);
  }, []);

  useEffect(() => {
    void loadServicios();
  }, [loadServicios]);

  useEffect(() => {
    if (loadingServicios || !location.hash) return;
    const targetId = location.hash.replace(/^#/, '');
    const scrollToTarget = () => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    const t1 = window.setTimeout(scrollToTarget, 90);
    const t2 = window.setTimeout(scrollToTarget, 420);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [location.hash, loadingServicios, servicios.length]);

  return (
    <main className="page-shell">
      <div className="container">
        <span className="eyebrow">
          <KineticText text="Encargos y Producción" variant="subtitle" />
        </span>
        <h1 className="section-title" style={{ marginTop: '0.55rem' }}>
          <KineticText text="Servicios Artísticos" variant="title" />
        </h1>
        <p className="section-lead" style={{ marginTop: '0.8rem', marginBottom: '2.5rem' }}>
          <KineticText
            text="Murales de gran formato, retratos por encargo, tatuajes personalizados de autor y digitalización de cintas VHS. Cotiza directamente por WhatsApp."
            variant="subtitle"
          />
        </p>

        {/* Mensaje amigable si falla la conexión con Supabase */}
        {fetchError && (
          <div
            role="alert"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              padding: '1rem 1.25rem',
              marginBottom: '1.75rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(217, 164, 65, 0.12)',
              border: '1px solid rgba(217, 164, 65, 0.42)',
              color: '#f4cf80',
              fontSize: '0.88rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <AlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{fetchError}</span>
            </div>
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: '0.4rem 0.9rem', fontSize: '0.8rem' }}
              onClick={() => void loadServicios()}
            >
              <RefreshCw size={14} /> Reintentar
            </button>
          </div>
        )}

        {/* Navegación rápida */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '3rem' }}>
          {servicios.map((s) => (
            <a key={s.id} href={`#${s.slug}`} className="filter-pill">
              {s.nombre}
            </a>
          ))}
        </div>

        {loadingServicios ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              padding: '4.5rem 1rem',
              color: 'var(--ink-secondary)',
              fontSize: '0.96rem',
            }}
          >
            <Loader2 size={22} color="#2ea399" style={{ animation: 'spin 1s linear infinite' }} />
            <span>Cargando servicios activos desde Supabase...</span>
          </div>
        ) : servicios.length === 0 ? (
          <p style={{ color: 'var(--ink-secondary)', padding: '3rem 0' }}>
            No hay servicios activos publicados en este momento.
          </p>
        ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3.5rem' }}>
          {servicios.map((servicio) => {
            const waUrl = buildWhatsAppUrl(
              config.whatsapp_numero,
              servicio.mensaje_whatsapp ||
                `Hola MarPled, me gustaría cotizar el servicio de ${servicio.nombre}.`
            );

            return (
              <section
                key={servicio.id}
                id={servicio.slug}
                className="servicio-section"
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '1.5rem',
                    marginBottom: '1.8rem',
                  }}
                >
                  <div style={{ maxWidth: '64ch' }}>
                    <span className="eyebrow">
                      <KineticText text="Servicio" variant="subtitle" />
                    </span>
                    <h2
                      style={{
                        fontSize: 'clamp(1.6rem, 3vw, 2.35rem)',
                        fontWeight: 400,
                        marginTop: '0.35rem',
                      }}
                    >
                      <KineticText text={servicio.nombre} variant="title" />
                    </h2>
                    <p
                      style={{
                        color: 'var(--ink-secondary)',
                        marginTop: '0.7rem',
                        lineHeight: 1.72,
                        fontWeight: 300,
                      }}
                    >
                      {servicio.descripcion}
                    </p>
                  </div>

                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary"
                  >
                    <MessageCircle size={17} /> Cotizar por WhatsApp
                  </a>
                </div>

                {/* Galería de muestras primero: Retratos y Murales usan galería destacada con pase automático, flechas y deslizamiento táctil */}
                {servicio.slug === 'retratos' || servicio.slug === 'murales' ? (
                  <RetratosGallery
                    imagenes={servicio.imagenes}
                    label={servicio.slug === 'murales' ? 'Mural' : 'Retrato'}
                    onOpenLightbox={(url) => setLightboxImg(url)}
                  />
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                      gap: '1rem',
                    }}
                  >
                    {servicio.imagenes.map((media, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLightboxImg(media)}
                        style={{
                          position: 'relative',
                          borderRadius: 'var(--radius-md)',
                          overflow: 'hidden',
                          border: '1px solid rgba(245, 242, 235, 0.1)',
                          aspectRatio: '4 / 3',
                          background: '#050505',
                          padding: 0,
                        }}
                      >
                        {isVideoMedia(media) ? (
                          <>
                            <video
                              src={media}
                              muted
                              playsInline
                              preload="metadata"
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            <span
                              className="badge badge-disponible"
                              style={{ position: 'absolute', bottom: '0.6rem', left: '0.6rem' }}
                            >
                              <Film size={12} /> Ver video
                            </span>
                          </>
                        ) : (
                          <img
                            src={media}
                            alt={`${servicio.nombre} muestra ${idx + 1}`}
                            loading="lazy"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {/* Cotizador semiautomático al final de Retratos */}
                {servicio.slug === 'retratos' && (
                  <CotizadorRetratos whatsappNumero={config.whatsapp_numero} />
                )}

                {/* Cotizador semiautomático al final de Murales */}
                {servicio.slug === 'murales' && (
                  <CotizadorMurales whatsappNumero={config.whatsapp_numero} />
                )}
              </section>
            );
          })}
        </div>
        )}
      </div>

      {lightboxImg && (
        <div className="modal-backdrop" onClick={() => setLightboxImg(null)}>
          <div
            style={{ position: 'relative', maxWidth: '92vw', maxHeight: '90vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setLightboxImg(null)}
              style={{ position: 'absolute', top: '-3rem', right: 0 }}
            >
              <X size={18} /> Cerrar
            </button>
            {isVideoMedia(lightboxImg) ? (
              <video
                src={lightboxImg}
                controls
                autoPlay
                playsInline
                style={{
                  maxWidth: '92vw',
                  maxHeight: '84vh',
                  borderRadius: 'var(--radius-md)',
                  background: '#000',
                }}
              />
            ) : (
              <img
                src={lightboxImg}
                alt="Vista ampliada"
                style={{
                  maxWidth: '92vw',
                  maxHeight: '84vh',
                  objectFit: 'contain',
                  borderRadius: 'var(--radius-md)',
                }}
              />
            )}
          </div>
        </div>
      )}
    </main>
  );
};
