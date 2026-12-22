import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { playBubblePop } from '../utils/uiSound';
import './PromoPopup.css';

const POPUP_DISMISSED_KEY = 'marpled_promo_popup_dismissed_v1';
const INTRO_SEEN_KEY = 'marpled_intro_seen';

/**
 * Pop-up publicitario compacto que aparece justo después de concluir la intro del logo.
 * No ocupa toda la pantalla y se cierra al pulsar la X en la esquina superior derecha.
 */
export const PromoPopup: React.FC = () => {
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // No mostrar en el panel de administración ni si ya fue cerrado en esta sesión
    if (location.pathname.startsWith('/admin')) return;
    try {
      if (window.sessionStorage.getItem(POPUP_DISMISSED_KEY) === '1') return;
    } catch {
      // continuar si sessionStorage no está disponible
    }

    // Precargar la imagen mientras se reproduce la intro para que abra al instante
    const preloader = new Image();
    preloader.src = '/assets/popup/popup-publicitario.jpeg';

    let timerId: number | null = null;

    const showPopup = () => {
      if (window.location.pathname.startsWith('/admin')) return;
      try {
        if (window.sessionStorage.getItem(POPUP_DISMISSED_KEY) === '1') return;
      } catch {
        // ignore
      }
      timerId = window.setTimeout(() => {
        setOpen(true);
      }, 350);
    };

    const handleIntroFinished = () => {
      showPopup();
    };

    window.addEventListener('marpled:intro-finished', handleIntroFinished);

    // Si el visitante ya había visto la intro en esta sesión, mostrar tras breve pausa
    try {
      if (window.sessionStorage.getItem(INTRO_SEEN_KEY) === '1') {
        timerId = window.setTimeout(() => {
          setOpen(true);
        }, 650);
      }
    } catch {
      // ignore
    }

    return () => {
      window.removeEventListener('marpled:intro-finished', handleIntroFinished);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleClose = () => {
    playBubblePop('soft');
    setOpen(false);
    try {
      window.sessionStorage.setItem(POPUP_DISMISSED_KEY, '1');
    } catch {
      // ignore
    }
  };

  if (!open || location.pathname.startsWith('/admin')) return null;

  return (
    <div
      className="promo-popup-backdrop"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Anuncio promocional MarPled"
    >
      <div className="promo-popup-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="promo-popup-close"
          onClick={handleClose}
          aria-label="Cerrar anuncio"
        >
          <X size={18} />
        </button>

        <img
          src="/assets/popup/popup-publicitario.jpeg"
          alt="Promoción MarPled — Retratos Navideños"
          className="promo-popup-img"
          loading="eager"
          decoding="async"
        />
      </div>
    </div>
  );
};
