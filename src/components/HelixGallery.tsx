import React, { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { SpiralItem } from '../types/database';
import { KineticText } from './KineticText';
import './HelixGallery.css';

const SPIRAL_THUMB_IDS = new Set([
  'obra-ats',
  'obra-paniquiado',
  'obra-pantalla-arcilla',
  'obra-lo-que-piensa',
  'obra-fuerza-2019',
  'obra-hombre-natura',
  'obra-rapto-leucipo',
  'obra-paisaje-pandemico',
  'obra-testaferro',
  'obra-aceptacion',
  'obra-ira',
  'obra-origen-materno',
  'obra-privileged-man',
  'proj-quito-quimera',
]);

function getSpiralThumb(id: string, fallbackUrl: string): string {
  return SPIRAL_THUMB_IDS.has(id) ? `/assets/espiral/${id}.jpg` : fallbackUrl;
}

export const HelixGallery: React.FC = () => {
  const { obras, proyectos } = useSiteData();
  const navigate = useNavigate();

  const sectionRef = useRef<HTMLElement | null>(null);
  const cardsRef = useRef<(HTMLElement | null)[]>([]);
  const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 768;

  // Recopilar obras y proyectos marcados con mostrar_en_espiral = true (usando miniaturas ligeras)
  const baseItems: SpiralItem[] = useMemo(() => {
    const spiralObras: SpiralItem[] = obras
      .filter((o) => o.mostrar_en_espiral)
      .map((o) => ({
        id: o.id,
        type: 'obra',
        title: o.titulo,
        subtitle: `${o.categoria} · ${o.anio}`,
        image: getSpiralThumb(o.id, o.imagen_principal),
        route: `/obras/${o.categoria}?obra=${encodeURIComponent(o.id)}`,
      }));

    const spiralProyectos: SpiralItem[] = proyectos
      .filter((p) => p.mostrar_en_espiral && p.imagenes.length > 0)
      .map((p) => ({
        id: p.id,
        type: 'proyecto',
        title: p.titulo,
        subtitle: `Proyecto · ${p.anio}`,
        image: getSpiralThumb(p.id, p.imagenes[0]),
        route: `/proyectos/${p.slug}`,
      }));

    const combined = [...spiralObras, ...spiralProyectos];
    if (combined.length === 0) {
      return obras.slice(0, 8).map((o) => ({
        id: o.id,
        type: 'obra',
        title: o.titulo,
        subtitle: `${o.categoria} · ${o.anio}`,
        image: getSpiralThumb(o.id, o.imagen_principal),
        route: `/obras/${o.categoria}?obra=${encodeURIComponent(o.id)}`,
      }));
    }
    return combined;
  }, [obras, proyectos]);

  // En móvil limitar cantidad de tarjetas para mantener 60fps fluidos; en escritorio duplicar para bucle denso
  const duplicatedItems = useMemo(() => {
    if (isMobileViewport) {
      return baseItems.slice(0, 12);
    }
    return [...baseItems, ...baseItems];
  }, [baseItems, isMobileViewport]);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl || duplicatedItems.length === 0) return;

    const count = duplicatedItems.length;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let heroVisible = true;
    let lastT = performance.now();
    let lastY = window.scrollY;
    let vel = 0;
    let rot = 0;
    let verticalDrift = 0;

    const metrics = {
      R: 420,
      cw: 220,
      ch: 280,
      stepY: 88,
      stepDeg: 42,
      total: 0,
    };

    const recalcMetrics = () => {
      const vw = window.innerWidth;
      if (vw < 600) {
        metrics.R = Math.max(185, vw * 0.44);
        metrics.cw = Math.min(155, vw * 0.39);
        metrics.ch = metrics.cw * 1.24;
        metrics.stepY = 74;
      } else if (vw < 1024) {
        metrics.R = Math.min(340, vw * 0.35);
        metrics.cw = 190;
        metrics.ch = 240;
        metrics.stepY = 82;
      } else {
        metrics.R = Math.min(440, vw * 0.31);
        metrics.cw = 222;
        metrics.ch = 278;
        metrics.stepY = 88;
      }
      metrics.stepDeg = 42;
      metrics.total = count * metrics.stepY;

      cardsRef.current.forEach((card) => {
        if (!card) return;
        card.style.width = `${metrics.cw.toFixed(0)}px`;
        card.style.height = `${metrics.ch.toFixed(0)}px`;
        card.style.marginLeft = `${(-metrics.cw / 2).toFixed(0)}px`;
        card.style.marginTop = `${(-metrics.ch / 2).toFixed(0)}px`;
      });
    };

    recalcMetrics();
    window.addEventListener('resize', recalcMetrics, { passive: true });

    const renderHelix = (t: number) => {
      if (!heroVisible) return;

      // Delta-time acotado para fluidez constante independiente de la tasa de refresco (60Hz/120Hz/144Hz)
      const dt = Math.min(64, Math.max(0, t - lastT)) / 1000;
      lastT = t;

      // Inercia y fricción sedosa basada en velocidad real de scroll
      const currentScrollY = window.scrollY;
      const dy = currentScrollY - lastY;
      lastY = currentScrollY;

      vel += dy * 0.06;
      vel *= 0.92;

      if (!reduce) {
        rot += dt * 9 + vel;
        verticalDrift += dt * 26 + vel * 2.4;
      }

      const total = metrics.total || 1;
      const radiusFixed = metrics.R.toFixed(0);

      for (let i = 0; i < count; i++) {
        const el = cardsRef.current[i];
        if (!el) continue;

        // Bucle vertical infinito sin saltos con aritmética modular
        const rawMod = (((i * metrics.stepY - verticalDrift) % total) + total) % total;
        const y = rawMod - total / 2;

        // Ángulo helicoidal continuo alrededor del cilindro 3D
        const ang = (y / metrics.stepY) * metrics.stepDeg + rot;
        const rad = (ang * Math.PI) / 180;
        const face = (Math.cos(rad) + 1) / 2;

        const edgeFade = Math.max(0, 1 - Math.abs(y) / (total * 0.46));
        const opacity = (0.16 + Math.pow(face, 1.45) * 0.84) * Math.min(1, edgeFade * 1.45);

        // Aceleración pura por GPU: translate3d + opacity sin filter:blur por frame
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) rotateY(${ang.toFixed(
          2
        )}deg) translateZ(${radiusFixed}px)`;
        el.style.opacity = opacity.toFixed(3);
        el.style.pointerEvents = face > 0.48 && opacity > 0.25 ? 'auto' : 'none';
        el.style.zIndex = String(Math.round(face * 36));
      }

      rafId = window.requestAnimationFrame(renderHelix);
    };

    // IntersectionObserver: pausa el bucle cuando la hélice sale del viewport para ahorrar CPU/GPU
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nowVisible = entry.isIntersecting;
        if (nowVisible && !heroVisible) {
          heroVisible = true;
          lastT = performance.now();
          lastY = window.scrollY;
          rafId = window.requestAnimationFrame(renderHelix);
        } else if (!nowVisible && heroVisible) {
          heroVisible = false;
          window.cancelAnimationFrame(rafId);
        }
      },
      { threshold: 0.02 }
    );

    observer.observe(sectionEl);
    rafId = window.requestAnimationFrame(renderHelix);

    return () => {
      heroVisible = false;
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', recalcMetrics);
    };
  }, [duplicatedItems]);

  return (
    <section id="inicio" ref={sectionRef} className="helix-section" aria-label="Galería en Espiral 3D">
      <div className="helix-sticky">
        <div className="helix-viewport">
          <div className="helix-cylinder-aura" aria-hidden="true" />
          <div id="helix">
            {duplicatedItems.map((item, idx) => (
              <figure
                key={`${item.id}-${idx}`}
                ref={(el) => {
                  cardsRef.current[idx] = el;
                }}
                className="helix-card"
                onClick={() => navigate(item.route)}
                role="button"
                tabIndex={0}
                aria-label={`Ver detalle de ${item.title}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(item.route);
                  }
                }}
              >
                <img
                  src={item.image}
                  alt={item.title}
                  loading={idx < 8 ? 'eager' : 'lazy'}
                  decoding="async"
                />
                <figcaption className="helix-card-caption">
                  <div className="helix-card-title">{item.title}</div>
                  <div className="helix-card-sub">{item.subtitle}</div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        {/* Texto flotante central */}
        <div className="helix-overlay-center">
          <span className="helix-eyebrow">
            <KineticText text="MarPled · Mar Pled Arte" variant="subtitle" />
          </span>
          <h1 className="helix-headline">
            <KineticText
              text="Bienvenido al mundo artístico de Marco Pilaguano."
              variant="hero"
            />
          </h1>
        </div>

        <a href="#statement" className="helix-hint">
          Desplaza para recorrer la espiral <ArrowDown size={14} />
        </a>
      </div>
    </section>
  );
};
