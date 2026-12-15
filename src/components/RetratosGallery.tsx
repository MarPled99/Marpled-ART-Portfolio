import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Pause, Play } from 'lucide-react';
import './RetratosGallery.css';

interface RetratosGalleryProps {
  imagenes: string[];
  onOpenLightbox: (url: string) => void;
}

export const RetratosGallery: React.FC<RetratosGalleryProps> = ({
  imagenes,
  onOpenLightbox,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  const total = imagenes.length;

  useEffect(() => {
    if (total <= 1 || !isPlaying || isHovered) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % total);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [total, isPlaying, isHovered]);

  if (total === 0) return null;

  const safeIdx = activeIdx % total;
  const activeUrl = imagenes[safeIdx];

  const handlePrev = () => {
    setActiveIdx((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setActiveIdx((prev) => (prev + 1) % total);
  };

  return (
    <div
      className="retratos-showcase"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label="Galería destacada de Retratos"
    >
      {/* Escena principal grande con jerarquía visual */}
      <div className="retratos-stage">
        <img
          src={activeUrl}
          alt=""
          aria-hidden="true"
          className="retratos-stage-ambient"
        />

        <button
          type="button"
          className="retratos-stage-trigger"
          onClick={() => onOpenLightbox(activeUrl)}
          aria-label={`Ampliar retrato ${safeIdx + 1} de ${total}`}
        >
          <img
            key={activeUrl}
            src={activeUrl}
            alt={`Retrato por encargo ${safeIdx + 1}`}
            className="retratos-stage-img"
          />
          <span className="retratos-expand-hint">
            <Maximize2 size={14} /> Ampliar
          </span>
        </button>

        {total > 1 && (
          <>
            <button
              type="button"
              className="retratos-nav-btn retratos-nav-prev"
              onClick={handlePrev}
              aria-label="Retrato anterior"
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              className="retratos-nav-btn retratos-nav-next"
              onClick={handleNext}
              aria-label="Siguiente retrato"
            >
              <ChevronRight size={22} />
            </button>

            <div className="retratos-stage-bar">
              <span className="retratos-counter">
                Retrato {safeIdx + 1} / {total}
              </span>
              <button
                type="button"
                className="retratos-play-btn"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'Pausar presentación' : 'Reproducir presentación'}
              >
                {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                <span>{isPlaying ? 'Pausar' : 'Auto'}</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Tira secundaria de miniaturas para navegación directa */}
      {total > 1 && (
        <div className="retratos-filmstrip" role="tablist" aria-label="Seleccionar retrato">
          {imagenes.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              role="tab"
              aria-selected={idx === safeIdx}
              className={`retratos-thumb ${idx === safeIdx ? 'active' : ''}`}
              onClick={() => setActiveIdx(idx)}
              aria-label={`Ver retrato ${idx + 1}`}
            >
              <img src={url} alt={`Miniatura retrato ${idx + 1}`} loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
