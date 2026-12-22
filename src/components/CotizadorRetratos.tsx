import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, FileText, Info, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../lib/supabase';
import { playBubblePop } from '../utils/uiSound';
import './CotizadorRetratos.css';

type DisciplinaRetrato = 'dibujo' | 'pintura';
type TecnicaId =
  | 'grafito'
  | 'carboncillo'
  | 'tinta_china'
  | 'acuarela'
  | 'acrilico'
  | 'oleo';
type SizeId = '13x18' | '20x25' | '20x30' | '30x40' | '40x50' | '50x70' | 'custom';
type FondoId = 'limpio' | 'difuminado' | 'detallado';

interface TecnicaOption {
  id: TecnicaId;
  nombre: string;
  disciplina: DisciplinaRetrato;
  sub: string;
}

interface SizeOption {
  id: Exclude<SizeId, 'custom'>;
  label: string;
  refLabel: string;
  ancho: number;
  alto: number;
  baseDibujo: number;
  baseAcuarela: number;
  baseAcrilicoOleo: number;
  marcoExtra: number;
}

const TECNICAS: TecnicaOption[] = [
  { id: 'grafito', nombre: 'Lápiz / Grafito', disciplina: 'dibujo', sub: 'B/N · Escala de grises' },
  { id: 'carboncillo', nombre: 'Carboncillo', disciplina: 'dibujo', sub: 'B/N · Alto contraste' },
  { id: 'tinta_china', nombre: 'Tinta China', disciplina: 'dibujo', sub: 'B/N · Tramado y aguada' },
  { id: 'acuarela', nombre: 'Acuarela', disciplina: 'pintura', sub: 'Color · Papel algodón' },
  { id: 'acrilico', nombre: 'Acrílico', disciplina: 'pintura', sub: 'Color · Lienzo o papel' },
  { id: 'oleo', nombre: 'Óleo', disciplina: 'pintura', sub: 'Color · Lienzo sobre bastidor (+20%)' },
];

// Tarifas calibradas con la tabla oficial de MarPled (A4 ~ 20x30 cm y A3 ~ 30x40 cm)
const SIZES: SizeOption[] = [
  {
    id: '13x18',
    label: '13 × 18 cm',
    refLabel: 'Formato íntimo',
    ancho: 13,
    alto: 18,
    baseDibujo: 8,
    baseAcuarela: 15,
    baseAcrilicoOleo: 18,
    marcoExtra: 10,
  },
  {
    id: '20x25',
    label: '20 × 25 cm',
    refLabel: 'Mediano clásico',
    ancho: 20,
    alto: 25,
    baseDibujo: 10,
    baseAcuarela: 18,
    baseAcrilicoOleo: 22,
    marcoExtra: 12,
  },
  {
    id: '20x30',
    label: '20 × 30 cm',
    refLabel: 'Equivalente A4',
    ancho: 20,
    alto: 30,
    baseDibujo: 10,
    baseAcuarela: 20,
    baseAcrilicoOleo: 25,
    marcoExtra: 14,
  },
  {
    id: '30x40',
    label: '30 × 40 cm',
    refLabel: 'Equivalente A3',
    ancho: 30,
    alto: 40,
    baseDibujo: 20,
    baseAcuarela: 40,
    baseAcrilicoOleo: 50,
    marcoExtra: 18,
  },
  {
    id: '40x50',
    label: '40 × 50 cm',
    refLabel: 'Gran formato',
    ancho: 40,
    alto: 50,
    baseDibujo: 30,
    baseAcuarela: 60,
    baseAcrilicoOleo: 75,
    marcoExtra: 24,
  },
  {
    id: '50x70',
    label: '50 × 70 cm',
    refLabel: 'Formato expositivo',
    ancho: 50,
    alto: 70,
    baseDibujo: 50,
    baseAcuarela: 100,
    baseAcrilicoOleo: 125,
    marcoExtra: 36,
  },
];

// Referencia para regla de tres por área (30 x 40 cm = 1200 cm²)
const REF_SIZE = SIZES[3]; // 30x40 cm
const REF_AREA_CM2 = REF_SIZE.ancho * REF_SIZE.alto; // 1200 cm²

const FONDOS: { id: FondoId; label: string; extra: number }[] = [
  { id: 'limpio', label: 'Fondo limpio', extra: 0 },
  { id: 'difuminado', label: 'Atmosférico / difuminado', extra: 5 },
  { id: 'detallado', label: 'Paisaje / detallado', extra: 12 },
];

interface CotizadorRetratosProps {
  whatsappNumero: string;
}

export const CotizadorRetratos: React.FC<CotizadorRetratosProps> = ({ whatsappNumero }) => {
  const [disciplina, setDisciplina] = useState<DisciplinaRetrato>('dibujo');
  const [tecnicaId, setTecnicaId] = useState<TecnicaId>('grafito');
  const [sizeId, setSizeId] = useState<SizeId>('20x30');
  const [customAncho, setCustomAncho] = useState<number>(60);
  const [customAlto, setCustomAlto] = useState<number>(80);
  const [personas, setPersonas] = useState<number>(1);
  const [fondoId, setFondoId] = useState<FondoId>('limpio');
  const [conMarco, setConMarco] = useState<boolean>(false);

  // Despliegue progresivo paso a paso en móviles (< 768px)
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const [mobileStep, setMobileStep] = useState<number>(1);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const visibleStep = isMobile ? mobileStep : 4;

  const maxPersonas = useMemo(() => {
    if (sizeId === '13x18') return 2;
    if (sizeId === '20x25' || sizeId === '20x30') return 4;
    if (sizeId === '30x40' || sizeId === '40x50') return 5;
    if (sizeId === '50x70') return 6;
    // Otras medidas (custom): escalar límite según el área en cm²
    const area = Math.max(10, customAncho || 10) * Math.max(10, customAlto || 10);
    if (area <= 320) return 2;
    if (area <= 750) return 4;
    if (area < 3000) return 5;
    return 6;
  }, [sizeId, customAncho, customAlto]);

  useEffect(() => {
    if (personas > maxPersonas) {
      setPersonas(maxPersonas);
    }
  }, [maxPersonas, personas]);

  const handleSelectDisciplina = (next: DisciplinaRetrato) => {
    playBubblePop();
    setDisciplina(next);
    const firstOfGroup = TECNICAS.find((t) => t.disciplina === next);
    if (firstOfGroup) setTecnicaId(firstOfGroup.id);
    setMobileStep((s) => Math.max(s, 2));
  };

  const tecnicasVisibles = useMemo(
    () => TECNICAS.filter((t) => t.disciplina === disciplina),
    [disciplina]
  );

  const selectedTecnica = TECNICAS.find((t) => t.id === tecnicaId) || TECNICAS[0];
  const selectedPresetSize =
    sizeId !== 'custom' ? SIZES.find((s) => s.id === sizeId) || SIZES[2] : null;
  const selectedFondo = FONDOS.find((f) => f.id === fondoId) || FONDOS[0];

  const activeSizeLabel =
    sizeId === 'custom'
      ? `${Math.max(10, customAncho || 0)} × ${Math.max(10, customAlto || 0)} cm (A medida)`
      : selectedPresetSize?.label || '20 × 30 cm';

  const calculo = useMemo(() => {
    let base = 0;
    let marcoPrecio = 0;

    if (sizeId === 'custom') {
      const w = Math.max(10, Number(customAncho) || 10);
      const h = Math.max(10, Number(customAlto) || 10);
      const areaCm2 = w * h;
      const ratio = areaCm2 / REF_AREA_CM2;

      const refBase =
        selectedTecnica.disciplina === 'dibujo'
          ? REF_SIZE.baseDibujo
          : selectedTecnica.id === 'acuarela'
          ? REF_SIZE.baseAcuarela
          : selectedTecnica.id === 'oleo'
          ? REF_SIZE.baseAcrilicoOleo * 1.2
          : REF_SIZE.baseAcrilicoOleo;

      // Regla de tres directa por área en cm² respecto al formato de referencia 30×40 cm
      base = Math.max(8, Math.round(refBase * ratio));
      marcoPrecio = Math.max(10, Math.round(REF_SIZE.marcoExtra * Math.sqrt(ratio)));
    } else {
      const s = selectedPresetSize || SIZES[2];
      base =
        selectedTecnica.disciplina === 'dibujo'
          ? s.baseDibujo
          : selectedTecnica.id === 'acuarela'
          ? s.baseAcuarela
          : selectedTecnica.id === 'oleo'
          ? Math.round(s.baseAcrilicoOleo * 1.2)
          : s.baseAcrilicoOleo;
      marcoPrecio = s.marcoExtra;
    }

    // Cada persona o rostro adicional aumenta un 15% el costo base de la obra
    const personasExtraCount = Math.max(0, personas - 1);
    const porcentajeExtraPersonas = personasExtraCount * 15;
    const costoPersonasExtra = Math.round(base * 0.15 * personasExtraCount);

    const costoFondo = selectedFondo.extra;
    const costoMarco = conMarco ? marcoPrecio : 0;
    const total = base + costoPersonasExtra + costoFondo + costoMarco;

    return {
      base,
      marcoPrecio,
      porcentajeExtraPersonas,
      costoPersonasExtra,
      costoFondo,
      costoMarco,
      total,
    };
  }, [sizeId, customAncho, customAlto, selectedPresetSize, selectedTecnica, personas, selectedFondo, conMarco]);

  const waUrl = useMemo(() => {
    const msg = `Hola MarPled, usé el cotizador de retratos en tu web y me gustaría encargar un retrato con estas cualidades:
• Disciplina: ${disciplina === 'dibujo' ? 'Dibujo (B/N)' : 'Pintura (Color)'}
• Técnica: ${selectedTecnica.nombre}
• Tamaño: ${activeSizeLabel}
• Personas / rostros: ${personas}${calculo.porcentajeExtraPersonas > 0 ? ` (+${calculo.porcentajeExtraPersonas}%)` : ''}
• Fondo: ${selectedFondo.label}
• Enmarcado: ${conMarco ? 'Sí, con marco' : 'Sin marco'}
• Estimado calculado: $ ${calculo.total} USD

¿Podríamos confirmar disponibilidad y envío de fotos de referencia?`;
    return buildWhatsAppUrl(whatsappNumero, msg);
  }, [
    whatsappNumero,
    disciplina,
    selectedTecnica,
    activeSizeLabel,
    personas,
    selectedFondo,
    conMarco,
    calculo.total,
    calculo.porcentajeExtraPersonas,
  ]);

  return (
    <div className="cotizador-box" aria-label="Cotizador semiautomático de retratos">
      <div className="cotizador-header">
        <div>
          <span className="eyebrow">
            <Calculator size={14} /> Cotizador Semiautomático
          </span>
          <h3 className="cotizador-title">Calcula el valor aproximado de tu retrato</h3>
        </div>
        <a
          href="/assets/servicios/retratos/Infografía de Precios para RETRATOS.pdf"
          target="_blank"
          rel="noreferrer"
          className="btn btn-outline"
          style={{ padding: '0.48rem 0.95rem', fontSize: '0.8rem' }}
        >
          <FileText size={14} /> Ver infografía de precios (PDF)
        </a>
      </div>

      <div className="cotizador-grid">
        {/* Columna izquierda: selección de cualidades */}
        <div>
          {/* Paso 1: Disciplina (jerarquía mayor) y Técnica */}
          <div className="cotizador-step">
            <span className="cotizador-step-title">1. Elige la disciplina y técnica</span>
            <div className="cotizador-group-row">
              <button
                type="button"
                className={`cotizador-discipline-chip ${disciplina === 'dibujo' ? 'active' : ''}`}
                onClick={() => handleSelectDisciplina('dibujo')}
              >
                <span className="cotizador-discipline-main">Dibujo</span>
                <span className="cotizador-discipline-sub">Grafito, Carboncillo, Tinta China</span>
              </button>
              <button
                type="button"
                className={`cotizador-discipline-chip ${disciplina === 'pintura' ? 'active' : ''}`}
                onClick={() => handleSelectDisciplina('pintura')}
              >
                <span className="cotizador-discipline-main">Pintura</span>
                <span className="cotizador-discipline-sub">Acuarela, Acrílico, Óleo</span>
              </button>
            </div>

            {visibleStep >= 2 && (
              <div className="cotizador-option-grid cotizador-step-reveal">
                {tecnicasVisibles.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`cotizador-chip ${tecnicaId === t.id ? 'active' : ''}`}
                    onClick={() => {
                      playBubblePop();
                      setTecnicaId(t.id);
                      setMobileStep((s) => Math.max(s, 3));
                    }}
                  >
                    <span className="cotizador-chip-main">{t.nombre}</span>
                    <span className="cotizador-chip-sub">{t.sub}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Paso 2: Tamaño (incluye 50x70 cm y Otras medidas con regla de tres) */}
          {visibleStep >= 3 && (
            <div className="cotizador-step cotizador-step-reveal">
              <span className="cotizador-step-title">2. Selecciona el tamaño (cm)</span>
              <div className="cotizador-option-grid">
                {SIZES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`cotizador-chip ${sizeId === s.id ? 'active' : ''}`}
                    onClick={() => {
                      playBubblePop();
                      setSizeId(s.id);
                      setMobileStep((st) => Math.max(st, 4));
                    }}
                  >
                    <span className="cotizador-chip-main">{s.label}</span>
                    <span className="cotizador-chip-sub">{s.refLabel}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className={`cotizador-chip ${sizeId === 'custom' ? 'active' : ''}`}
                  onClick={() => {
                    playBubblePop();
                    setSizeId('custom');
                    setMobileStep((st) => Math.max(st, 4));
                  }}
                >
                  <span className="cotizador-chip-main">Otras medidas</span>
                  <span className="cotizador-chip-sub">Cálculo a medida (cm)</span>
                </button>
              </div>

              {sizeId === 'custom' && (
                <div className="cotizador-custom-panel cotizador-step-reveal">
                  <div className="cotizador-two-col">
                    <div>
                      <label className="cotizador-field-label" htmlFor="retrato-custom-w">
                        Ancho deseado (cm)
                      </label>
                      <input
                        id="retrato-custom-w"
                        type="number"
                        min={10}
                        max={300}
                        className="form-input"
                        value={customAncho}
                        onChange={(e) => setCustomAncho(Number(e.target.value))}
                      />
                    </div>
                    <div>
                      <label className="cotizador-field-label" htmlFor="retrato-custom-h">
                        Alto deseado (cm)
                      </label>
                      <input
                        id="retrato-custom-h"
                        type="number"
                        min={10}
                        max={300}
                        className="form-input"
                        value={customAlto}
                        onChange={(e) => setCustomAlto(Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <p className="cotizador-note">
                    Área calculada:{' '}
                    <strong>
                      {Math.max(10, customAncho || 0) * Math.max(10, customAlto || 0)} cm²
                    </strong>{' '}
                    — precio estimado automáticamente mediante regla de tres proporcional a los
                    tamaños disponibles.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Paso 3: Cantidad de personas y acabados */}
          {visibleStep >= 4 && (
            <div className="cotizador-step cotizador-step-reveal" style={{ marginBottom: 0 }}>
              <span className="cotizador-step-title">3. Personas, fondo y enmarcado</span>
              <div className="cotizador-two-col">
                <div>
                  <span className="cotizador-field-label">
                    Número de personas / rostros (máx. {maxPersonas} en este formato)
                  </span>
                  <div className="cotizador-personas-row">
                    {[1, 2, 3, 4, 5, 6].map((num) => {
                      const disabled = num > maxPersonas;
                      return (
                        <button
                          key={num}
                          type="button"
                          disabled={disabled}
                          className={`filter-pill ${personas === num ? 'active' : ''}`}
                          style={disabled ? { opacity: 0.28, cursor: 'not-allowed' } : undefined}
                          title={
                            disabled
                              ? `En este formato el máximo permitido es ${maxPersonas} personas`
                              : undefined
                          }
                          onClick={() => {
                            if (disabled) return;
                            playBubblePop();
                            setPersonas(num);
                          }}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="cotizador-field-label" htmlFor="retrato-fondo">
                    Tipo de fondo
                  </label>
                  <select
                    id="retrato-fondo"
                    className="form-select"
                    value={fondoId}
                    onChange={(e) => {
                      playBubblePop('soft');
                      setFondoId(e.target.value as FondoId);
                    }}
                  >
                    {FONDOS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label} {f.extra > 0 ? `(+$${f.extra})` : '(Incluido)'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <p
                className="cotizador-note"
                style={{ display: 'flex', alignItems: 'flex-start', gap: '0.4rem' }}
              >
                <Info size={14} style={{ flexShrink: 0, marginTop: '0.15rem' }} />
                <span>
                  <strong>Nota:</strong> la cantidad de personas o rostros retratados aumenta un{' '}
                  <strong>15% el costo de la obra</strong> por cada rostro adicional.
                </span>
              </p>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  marginTop: '0.9rem',
                  fontSize: '0.88rem',
                  color: 'var(--ink-primary)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={conMarco}
                  onChange={(e) => {
                    playBubblePop('soft');
                    setConMarco(e.target.checked);
                  }}
                  style={{ accentColor: '#1f7a73', width: 16, height: 16 }}
                />
                Incluir enmarcado artesanal (+$ {calculo.marcoPrecio} USD)
              </label>
            </div>
          )}
        </div>

        {/* Columna derecha: resumen y botón a WhatsApp */}
        {visibleStep >= 4 && (
          <aside className="cotizador-summary cotizador-step-reveal">
          <div>
            <span className="eyebrow" style={{ fontSize: '0.68rem' }}>
              Costo Aproximado
            </span>
            <div className="cotizador-price-display">$ {calculo.total} USD</div>
            <p style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>
              Valor referencial sujeto a complejidad de la fotografía y detalles finales.
            </p>
          </div>

          <ul className="cotizador-breakdown">
            <li>
              <span>Técnica base ({selectedTecnica.nombre})</span>
              <strong>$ {calculo.base}</strong>
            </li>
            <li>
              <span>Tamaño</span>
              <strong>{activeSizeLabel}</strong>
            </li>
            <li>
              <span>
                Personas ({personas} {personas === 1 ? 'rostro' : 'rostros'}
                {calculo.porcentajeExtraPersonas > 0 ? ` · +${calculo.porcentajeExtraPersonas}%` : ''})
              </span>
              <strong>
                {calculo.costoPersonasExtra > 0 ? `+$ ${calculo.costoPersonasExtra}` : 'Incluido'}
              </strong>
            </li>
            <li>
              <span>Fondo ({selectedFondo.label})</span>
              <strong>{calculo.costoFondo > 0 ? `+$ ${calculo.costoFondo}` : 'Incluido'}</strong>
            </li>
            <li>
              <span>Enmarcado</span>
              <strong>{calculo.costoMarco > 0 ? `+$ ${calculo.costoMarco}` : 'Sin marco'}</strong>
            </li>
          </ul>

          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.88rem' }}
            onClick={() => playBubblePop()}
          >
            <MessageCircle size={17} /> Enviar cotización por WhatsApp
          </a>
        </aside>
        )}
      </div>
    </div>
  );
};
