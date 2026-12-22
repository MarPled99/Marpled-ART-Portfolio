import React, { useEffect, useState } from 'react';

let cachedMediaguaSvg: string | null = null;
let inflightPromise: Promise<string> | null = null;

const loadMediaguaSvg = (): Promise<string> => {
  if (cachedMediaguaSvg) return Promise.resolve(cachedMediaguaSvg);
  if (!inflightPromise) {
    inflightPromise = fetch('/assets/identidad/logo-mediaguastudio.svg')
      .then((res) => res.text())
      .then((raw) => {
        const cleaned = raw
          .replace(/<\?xml[\s\S]*?\?>/i, '')
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/'BebasNeue-Regular'/g, "'Bebas Neue', 'BebasNeue-Regular', sans-serif")
          .replace(
            /'Montserrat-Bold'/g,
            "'Montserrat', 'Montserrat-Bold', sans-serif; font-weight: 700"
          )
          .replace(
            /<svg([^>]*)>/i,
            '<svg$1 style="width:100%;height:100%;display:block;overflow:hidden;">'
          );
        cachedMediaguaSvg = cleaned;
        return cleaned;
      })
      .catch(() => '');
  }
  return inflightPromise;
};

interface MediaguaLogoProps {
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

/**
 * Renderiza el SVG oficial de Mediagua Studio de forma inline para que el navegador
 * aplique exactamente las tipografías originales (Bebas Neue + Montserrat Bold)
 * respetando la proporción y alineación diseñada en Illustrator.
 */
export const MediaguaLogo: React.FC<MediaguaLogoProps> = ({
  className,
  style,
  ariaLabel = 'Logo oficial Mediagua Studio',
}) => {
  const [svgMarkup, setSvgMarkup] = useState<string>(cachedMediaguaSvg ?? '');

  useEffect(() => {
    let active = true;
    if (!cachedMediaguaSvg) {
      void loadMediaguaSvg().then((markup) => {
        if (active && markup) setSvgMarkup(markup);
      });
    }
    return () => {
      active = false;
    };
  }, []);

  if (!svgMarkup) {
    return (
      <div
        className={className}
        style={style}
        role="img"
        aria-label={ariaLabel}
      />
    );
  }

  return (
    <div
      className={className}
      style={style}
      role="img"
      aria-label={ariaLabel}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
};
