import React, { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { SpiralItem } from '../types/database';
import { KineticText } from './KineticText';
import './HelixGallery.css';

gsap.registerPlugin(ScrollTrigger);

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
    let rafId = 0;
    let isVisible = true;
    let autoDrift = 0;

    // Estado de scroll con inercia suave sincronizado con GSAP ScrollTrigger
    const scrollState = { target: 0, current: 0 };

    const metrics = {
      R: 420,
      cw: 220,
      ch: 280,
      stepY: 115,
      stepDeg: 32,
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
      // Paso angular firme para dibujar vueltas claras de un cilindro 3D
      metrics.stepDeg = 42;
      metrics.total = count * metrics.stepY;

      cardsRef.current.forEach((card) => {
        if (!card) return;
        card.style.width = `${metrics.cw}px`;
        card.style.height = `${metrics.ch}px`;
        card.style.marginLeft = `${-metrics.cw / 2}px`;
        card.style.marginTop = `${-metrics.ch / 2}px`;
      });
    };

    recalcMetrics();
    window.addEventListener('resize', recalcMetrics);

    const trigger = ScrollTrigger.create({
      trigger: sectionEl,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        scrollState.target = self.progress * metrics.total * 1.45;
      },
    });

    const renderFrame = () => {
      if (!isVisible) return;

      // Inercia suave + rotación continua orgánica sobre el eje del cilindro
      autoDrift += 0.48;
      scrollState.current += (scrollState.target - scrollState.current) * 0.085;
      const shift = scrollState.current + autoDrift;
      const total = metrics.total || 1;
      const spinOffsetDeg = shift * 0.24;

      for (let i = 0; i < count; i++) {
        const card = cardsRef.current[i];
        if (!card) continue;

        // Aritmética modular para bucle vertical infinito sin saltos
        const rawMod = ((i * metrics.stepY - shift) % total + total) % total;
        const y = rawMod - total / 2;

        // Ángulo helicoidal alrededor del cilindro 3D
        const ang = (y / metrics.stepY) * metrics.stepDeg + spinOffsetDeg;
        const rad = (ang * Math.PI) / 180;
        const face = (Math.cos(rad) + 1) / 2;

        // Profundidad volumétrica: en móvil usar solo transform + opacity (GPU puro 60fps sin filter blur)
        const edgeFade = Math.max(0, 1 - Math.abs(y) / (total * 0.46));
        const opacity = (0.18 + Math.pow(face, 1.35) * 0.82) * Math.min(1, edgeFade * 1.45);

        card.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotateY(${ang.toFixed(
          2
        )}deg) translateZ(${metrics.R.toFixed(1)}px)`;
        card.style.opacity = opacity.toFixed(3);

        if (window.innerWidth >= 768) {
          const brightness = 0.24 + Math.pow(face, 1.2) * 0.82;
          const blurPx = face < 0.35 ? (0.35 - face) * 6.5 : 0;
          card.style.filter =
            blurPx > 0.1
              ? `brightness(${brightness.toFixed(3)}) blur(${blurPx.toFixed(2)}px)`
              : `brightness(${brightness.toFixed(3)})`;
        } else {
          card.style.filter = 'none';
        }
        card.style.pointerEvents = face > 0.46 && opacity > 0.25 ? 'auto' : 'none';
        card.style.zIndex = String(Math.round(face * 36));
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    // IntersectionObserver para pausar el bucle rAF cuando #inicio salga del viewport
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nowVisible = entry.isIntersecting;
        if (nowVisible && !isVisible) {
          isVisible = true;
          rafId = window.requestAnimationFrame(renderFrame);
        } else if (!nowVisible && isVisible) {
          isVisible = false;
          window.cancelAnimationFrame(rafId);
        }
      },
      { threshold: 0.02 }
    );

    observer.observe(sectionEl);
    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      isVisible = false;
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      trigger.kill();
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
