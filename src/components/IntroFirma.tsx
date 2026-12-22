import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import './IntroFirma.css';

const INTRO_STORAGE_KEY = 'marpled_intro_seen';
export const REPLAY_INTRO_EVENT = 'marpled:replay-intro';

interface ParsedLogoSvg {
  viewBox: string;
  paths: string[];
}

export const IntroFirma: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(INTRO_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [exiting, setExiting] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [logoData, setLogoData] = useState<ParsedLogoSvg | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  const cleanup = useCallback(() => {
    if (tlRef.current) {
      tlRef.current.kill();
      tlRef.current = null;
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const finishIntro = useCallback(() => {
    cleanup();
    try {
      sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setExiting(true);
    hideTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      setExiting(false);
      window.dispatchEvent(new CustomEvent('marpled:intro-finished'));
    }, 980);
  }, [cleanup]);

  // En móviles usar revelado GPU directo (60fps sin sobrecargar CPU con 19 clipPaths)
  useEffect(() => {
    if (!visible || !isMobile) return;
    const autoEnd = window.setTimeout(() => {
      finishIntro();
    }, 1850);
    return () => window.clearTimeout(autoEnd);
  }, [visible, isMobile, runKey, finishIntro]);

  // Cargar los 19 trazos vectoriales solo en escritorio
  useEffect(() => {
    if (isMobile) return;
    let cancelled = false;
    fetch('/assets/identidad/logo-marpledart.svg')
      .then((res) => res.text())
      .then((svgText) => {
        if (cancelled) return;
        const parser = new DOMParser();
        const doc = parser.parseFromString(svgText, 'image/svg+xml');
        const svgEl = doc.querySelector('svg');
        const viewBox = svgEl?.getAttribute('viewBox') || '0 0 2000 2000';
        const paths = Array.from(doc.querySelectorAll('path'))
          .map((el) => el.getAttribute('d') || '')
          .filter((d) => d.trim().length > 0);
        setLogoData({ viewBox, paths });
      })
      .catch(() => {
        if (!cancelled) setLogoData({ viewBox: '0 0 2000 2000', paths: [] });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Permitir volver a ver la intro desde el botón del pie de página
  useEffect(() => {
    const handleReplay = () => {
      cleanup();
      setExiting(false);
      setVisible(true);
      setRunKey((k) => k + 1);
    };
    window.addEventListener(REPLAY_INTRO_EVENT, handleReplay);
    return () => window.removeEventListener(REPLAY_INTRO_EVENT, handleReplay);
  }, [cleanup]);

  // Animación fluida a 60fps con GSAP en escritorio
  useEffect(() => {
    if (!visible || isMobile || !logoData || logoData.paths.length === 0) return;
    const svg = svgRef.current;
    if (!svg) return;

    cleanup();

    const pathEls = Array.from(svg.querySelectorAll<SVGPathElement>('#grupo-firma path'));
    const rectEls = Array.from(svg.querySelectorAll<SVGRectElement>('.stroke-clip-rect'));
    if (pathEls.length === 0 || rectEls.length !== pathEls.length) return;

    const tl = gsap.timeline({
      delay: 0.2,
      onComplete: () => {
        gsap.delayedCall(0.55, finishIntro);
      },
    });
    tlRef.current = tl;

    pathEls.forEach((pathEl, idx) => {
      const rect = rectEls[idx];
      const box = pathEl.getBBox();
      const pad = 12;
      const x = box.x - pad;
      const y = box.y - pad;
      const w = box.width + pad * 2;
      const h = box.height + pad * 2;
      const isHorizontal = w > h * 1.15;

      // Posicionar el rectángulo de recorte en el inicio del trazo
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(y));

      if (isHorizontal) {
        rect.setAttribute('width', '0');
        rect.setAttribute('height', String(h));
        tl.to(
          rect,
          {
            attr: { width: w },
            duration: Math.min(0.32, Math.max(0.14, w / 2800)),
            ease: 'power2.out',
          },
          idx === 0 ? 0 : '-=0.05'
        );
      } else {
        rect.setAttribute('width', String(w));
        rect.setAttribute('height', '0');
        tl.to(
          rect,
          {
            attr: { height: h },
            duration: Math.min(0.32, Math.max(0.14, h / 2800)),
            ease: 'power2.out',
          },
          idx === 0 ? 0 : '-=0.05'
        );
      }
    });

    return () => {
      cleanup();
    };
  }, [visible, logoData, runKey, cleanup, finishIntro]);

  if (!visible) return null;

  return (
    <div
      className={`intro-firma ${exiting ? 'is-exiting' : ''}`}
      role="dialog"
      aria-label="Introducción animada del logo MarPled"
    >
      <div className="intro-firma-inner">
        {isMobile ? (
          <img
            key={runKey}
            src="/assets/identidad/logo-marpledart.svg"
            alt="Logo vectorial MarPled"
            className="intro-mobile-logo"
          />
        ) : (
          logoData &&
          logoData.paths.length > 0 && (
            <svg
              key={runKey}
              ref={svgRef}
              id="svg-intro"
              viewBox={logoData.viewBox}
              xmlns="http://www.w3.org/2000/svg"
              aria-label="Logo vectorial MarPled"
            >
              <defs>
                {logoData.paths.map((_, idx) => (
                  <clipPath key={idx} id={`clip-trazo-${runKey}-${idx}`}>
                    <rect className="stroke-clip-rect" x="0" y="0" width="0" height="0" />
                  </clipPath>
                ))}
              </defs>

              {/* Trazos oficiales en blanco roto sólido (#F5F2EB) sin contornos, en el orden exacto del SVG */}
              <g id="grupo-firma" fill="#F5F2EB" stroke="none">
                {logoData.paths.map((d, idx) => (
                  <path
                    key={idx}
                    d={d}
                    clipPath={`url(#clip-trazo-${runKey}-${idx})`}
                  />
                ))}
              </g>
            </svg>
          )
        )}

        <span className="intro-firma-subtitle">
          Marco Pilaguano · Mar Pled Arte
        </span>
      </div>

      <button type="button" className="intro-skip-btn" onClick={finishIntro}>
        Saltar intro
      </button>
    </div>
  );
};
