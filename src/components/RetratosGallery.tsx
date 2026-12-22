import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Film, Maximize2, Pause, Play, ZoomIn } from 'lucide-react';
import {
  playBubblePop,
  startGalleryHoverAmbience,
  stopGalleryHoverAmbience,
} from '../utils/uiSound';
import './RetratosGallery.css';

function isVideoMedia(url: string): boolean {
  return /\.(mp4|webm|mov)$/i.test(url);
}

interface RetratosGalleryProps {
  imagenes: string[];
  onOpenLightbox: (url: string) => void;
  label?: string;
}

export const RetratosGallery: React.FC<RetratosGalleryProps> = ({
  imagenes,
  onOpenLightbox,
  label = 'Retrato',
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomPos, setZoomPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  const total = imagenes.length;

  useEffect(() => {
    if (total <= 1 || !isPlaying || isHovered) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % total);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [total, isPlaying, isHovered]);

  useEffect(() => {
    return () => {
      stopGalleryHoverAmbience();
    };
  }, []);

  if (total === 0) return null;

  const safeIdx = activeIdx % total;
  const activeUrl = imagenes[safeIdx];
  const activeIsVideo = isVideoMedia(activeUrl);

  const handlePrev = () => {
    playBubblePop('soft');
    setActiveIdx((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    playBubblePop('soft');
    setActiveIdx((prev) => (prev + 1) % total);
  };

  const handleStageMouseEnter = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      setZoomActive(true);
      startGalleryHoverAmbience();
    }
  };

  const handleStageMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!zoomActive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomPos({ x, y });
  };

  const handleStageMouseLeave = () => {
    setZoomActive(false);
    setZoomPos({ x: 50, y: 50 });
    stopGalleryHoverAmbience();
  };

  return (
    <div
      className="retratos-showcase"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        if (touchStartX === null || total <= 1) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX;
        const diff = touchStartX - endX;
        if (Math.abs(diff) > 40) {
          if (diff > 0) handleNext();
          else handlePrev();
        }
        setTouchStartX(null);
      }}
      aria-label={`Galería destacada de ${label}s`}
    >
      {/* Escena principal grande con jerarquía visual */}
      <div className="retratos-stage">
        {!activeIsVideo && (
          <img
            src={activeUrl}
            alt=""
            aria-hidden="true"
            className="retratos-stage-ambient"
          />
        )}

        <button
          type="button"
          className={`retratos-stage-trigger ${zoomActive && !activeIsVideo ? 'zooming' : ''}`}
          onClick={() => onOpenLightbox(activeUrl)}
          onMouseEnter={activeIsVideo ? undefined : handleStageMouseEnter}
          onMouseMove={activeIsVideo ? undefined : handleStageMouseMove}
          onMouseLeave={handleStageMouseLeave}
          aria-label={`Ampliar ${label.toLowerCase()} ${safeIdx + 1} de ${total}`}
        >
          {activeIsVideo ? (
            <video
              key={activeUrl}
              src={activeUrl}
              muted
              autoPlay
              loop
              playsInline
              className="retratos-stage-img"
            />
          ) : (
            <img
              key={activeUrl}
              src={activeUrl}
              alt={`${label} ${safeIdx + 1}`}
              className="retratos-stage-img"
              style={
                zoomActive
                  ? {
                      transform: 'scale(1.85)',
                      transformOrigin: `${zoomPos.x.toFixed(1)}% ${zoomPos.y.toFixed(1)}%`,
                    }
                  : undefined
              }
            />
          )}
          <span className="retratos-expand-hint">
            {activeIsVideo ? (
              <>
                <Film size={14} /> Video · Clic para ver con audio
              </>
            ) : zoomActive ? (
              <>
                <ZoomIn size={14} /> Zoom detalle · Clic para pantalla completa
              </>
            ) : (
              <>
                <Maximize2 size={14} /> Ampliar
              </>
            )}
          </span>
        </button>

        {total > 1 && (
          <>
            <button
              type="button"
              className="retratos-nav-btn retratos-nav-prev"
              onClick={handlePrev}
              aria-label={`${label} anterior`}
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              className="retratos-nav-btn retratos-nav-next"
              onClick={handleNext}
              aria-label={`Siguiente ${label.toLowerCase()}`}
            >
              <ChevronRight size={22} />
            </button>

            <div className="retratos-stage-bar">
              <span className="retratos-counter">
                {label} {safeIdx + 1} / {total}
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
              onClick={() => {
                playBubblePop('soft');
                setActiveIdx(idx);
              }}
              aria-label={`Ver ${label.toLowerCase()} ${idx + 1}`}
            >
              {isVideoMedia(url) ? (
                <video
                  src={url}
                  muted
                  playsInline
                  preload="metadata"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <img src={url} alt={`Miniatura ${label.toLowerCase()} ${idx + 1}`} loading="lazy" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
