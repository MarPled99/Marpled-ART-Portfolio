import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const SESSION_KEY = 'marpled_analytics_sid';
const REFERRER_KEY = 'marpled_analytics_ref';
const LOCATION_KEY = 'marpled_analytics_loc';
const OWNER_FLAG_KEY = 'marpled_is_owner_device';

let cachedLocationPromise: Promise<string> | null = null;

function resolveLocation(): Promise<string> {
  try {
    const saved = window.sessionStorage.getItem(LOCATION_KEY);
    if (saved) return Promise.resolve(saved);
  } catch {
    // ignore
  }
  if (cachedLocationPromise) return cachedLocationPromise;

  cachedLocationPromise = (async () => {
    try {
      // 1. Intentar endpoint nativo de Vercel (/api/geo) — instantáneo y sin límite de cuota
      const res = await fetch('/api/geo');
      if (res.ok) {
        const data = (await res.json()) as { ubicacion?: string };
        if (data.ubicacion) {
          try {
            window.sessionStorage.setItem(LOCATION_KEY, data.ubicacion);
          } catch {
            // ignore
          }
          return data.ubicacion;
        }
      }
    } catch {
      // continuar con respaldo
    }

    try {
      // 2. Respaldo ligero para pruebas locales o entornos sin cabeceras Vercel
      const res2 = await fetch('https://ipwho.is/?fields=city,region,country_code');
      if (res2.ok) {
        const d2 = (await res2.json()) as {
          city?: string;
          region?: string;
          country_code?: string;
        };
        const label = [d2.city, d2.region, d2.country_code].filter(Boolean).join(', ');
        if (label) {
          try {
            window.sessionStorage.setItem(LOCATION_KEY, label);
          } catch {
            // ignore
          }
          return label;
        }
      }
    } catch {
      // ignore
    }

    return 'Desconocida';
  })();

  return cachedLocationPromise;
}

function isOwnerDevice(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    if (
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1'
    ) {
      return true;
    }
    if (window.localStorage.getItem(OWNER_FLAG_KEY) === '1') return true;
    if (document.cookie.includes(`${OWNER_FLAG_KEY}=1`)) return true;
    return false;
  } catch {
    return false;
  }
}

function markOwnerDevice(): void {
  try {
    window.localStorage.setItem(OWNER_FLAG_KEY, '1');
    document.cookie = `${OWNER_FLAG_KEY}=1; max-age=31536000; path=/; SameSite=Lax`;
  } catch {
    // ignorar si localStorage no está disponible
  }
}

function getSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `sid-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    window.sessionStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return `sid-${Date.now()}`;
  }
}

function detectReferrer(): string {
  try {
    const saved = window.sessionStorage.getItem(REFERRER_KEY);
    if (saved) return saved;

    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source')?.trim();
    let label = 'Directo';

    if (utmSource) {
      label = utmSource.charAt(0).toUpperCase() + utmSource.slice(1);
    } else if (document.referrer) {
      try {
        const host = new URL(document.referrer).hostname.toLowerCase();
        if (host.includes('instagram')) label = 'Instagram';
        else if (host.includes('tiktok')) label = 'TikTok';
        else if (host.includes('facebook') || host.includes('fb.')) label = 'Facebook';
        else if (host.includes('whatsapp') || host.includes('wa.me')) label = 'WhatsApp';
        else if (host.includes('google.')) label = 'Google';
        else if (host.includes('youtube')) label = 'YouTube';
        else if (host.includes('twitter') || host.includes('x.com') || host.includes('t.co'))
          label = 'X / Twitter';
        else if (host && host !== window.location.hostname) label = host.replace(/^www\./, '');
      } catch {
        label = 'Externo';
      }
    }

    window.sessionStorage.setItem(REFERRER_KEY, label);
    return label;
  } catch {
    return 'Directo';
  }
}

function getDeviceType(): 'mobile' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  return window.innerWidth < 768 ? 'mobile' : 'desktop';
}

function extractClickLabel(el: HTMLElement): string {
  const aria = el.getAttribute('aria-label')?.trim();
  if (aria) return aria.slice(0, 72);

  const text = (el.innerText || el.textContent || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text) return text.slice(0, 72);

  const img = el.querySelector('img');
  if (img?.alt) return img.alt.slice(0, 72);

  if (el instanceof HTMLAnchorElement && el.getAttribute('href')) {
    return el.getAttribute('href')!.slice(0, 72);
  }
  return 'Elemento interactivo';
}

async function recordEvent(payload: {
  tipo: 'pageview' | 'click';
  ruta: string;
  elemento?: string;
}): Promise<void> {
  if (!supabase) return;
  try {
    if (isOwnerDevice() || window.location.pathname.startsWith('/admin')) return;
    // Verificar sesión activa ANTES de insertar para evitar condición de carrera al cargar la página
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session) {
      markOwnerDevice();
      return;
    }
    const ubicacion = await resolveLocation();
    await supabase.from('eventos_analitica').insert({
      session_id: getSessionId(),
      tipo: payload.tipo,
      ruta: payload.ruta,
      elemento: payload.elemento || '',
      dispositivo: getDeviceType(),
      referrer: detectReferrer(),
      ubicacion,
    });
  } catch {
    // Nunca interrumpir la experiencia del visitante si falla la red
  }
}

/**
 * Rastreador ligero y respetuoso con la privacidad: registra páginas visitadas
 * y clics en botones/enlaces/obras (excluyendo /admin) en Supabase.
 */
export const AnalyticsTracker: React.FC = () => {
  const location = useLocation();
  const lastClickRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });
  const isAdminRef = useRef<boolean>(isOwnerDevice());

  // Detectar si el usuario es el administrador (sesión Supabase, /admin o parámetro ?marpled_owner=1)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('marpled_owner') === '1' || window.location.pathname.startsWith('/admin')) {
        isAdminRef.current = true;
        markOwnerDevice();
      }
    } catch {
      // ignore
    }
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        isAdminRef.current = true;
        markOwnerDevice();
      }
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (nextSession) {
        isAdminRef.current = true;
        markOwnerDevice();
      }
    });
    return () => subscription.unsubscribe();
  }, [location.pathname, location.search]);

  // 1. Registrar cada cambio de página/sección (excluyendo al dueño y /admin)
  useEffect(() => {
    if (location.pathname.startsWith('/admin') || isAdminRef.current) return;
    const ruta = `${location.pathname}${location.hash || ''}` || '/';
    void recordEvent({ tipo: 'pageview', ruta });
  }, [location.pathname, location.hash]);

  // 2. Registrar clics en enlaces, botones y tarjetas de obra (excluyendo al dueño y /admin)
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (window.location.pathname.startsWith('/admin') || isAdminRef.current) return;
      const target = event.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest(
        'a, button, [role="button"], .obra-card, .helix-card'
      ) as HTMLElement | null;
      if (!interactive) return;

      const label = extractClickLabel(interactive);
      if (!label) return;

      const ruta = `${window.location.pathname}${window.location.hash || ''}` || '/';
      const dedupeKey = `${ruta}::${label}`;
      const now = Date.now();
      if (lastClickRef.current.key === dedupeKey && now - lastClickRef.current.ts < 900) {
        return;
      }
      lastClickRef.current = { key: dedupeKey, ts: now };

      void recordEvent({
        tipo: 'click',
        ruta,
        elemento: label,
      });
    };

    document.addEventListener('click', handleClick, { passive: true });
    return () => document.removeEventListener('click', handleClick);
  }, []);

  return null;
};
