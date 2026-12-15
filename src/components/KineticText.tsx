import React from 'react';
import './KineticText.css';

interface KineticTextProps {
  text: string;
  variant?: 'hero' | 'title' | 'subtitle';
  className?: string;
}

/**
 * Texto cinético interactivo al pasar el cursor (solo escritorio con pointer fino).
 * Divide por palabras para evitar quiebres incorrectos de línea y anima cada letra
 * con elevación magnética, micro-vibración orgánica y acento tipográfico.
 */
export const KineticText: React.FC<KineticTextProps> = ({
  text,
  variant = 'title',
  className = '',
}) => {
  const tokens = text.split(/(\s+)/);

  return (
    <span
      className={`kinetic-text kinetic-text--${variant} ${className}`.trim()}
      aria-label={text}
    >
      {tokens.map((token, tokenIdx) => {
        if (/^\s+$/.test(token)) {
          return (
            <span key={`space-${tokenIdx}`} className="kinetic-space" aria-hidden="true">
              {' '}
            </span>
          );
        }

        return (
          <span key={`word-${tokenIdx}`} className="kinetic-word" aria-hidden="true">
            {Array.from(token).map((char, charIdx) => (
              <span
                key={`char-${tokenIdx}-${charIdx}`}
                className="kinetic-char"
              >
                {char}
              </span>
            ))}
          </span>
        );
      })}
    </span>
  );
};
