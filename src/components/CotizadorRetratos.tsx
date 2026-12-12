import React, { useMemo, useState } from 'react';
import { Calculator, FileText, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../lib/supabase';
import './CotizadorRetratos.css';

type DisciplinaRetrato = 'dibujo' | 'pintura';
type TecnicaId =
  | 'grafito'
  | 'carboncillo'
  | 'tinta_china'
  | 'acuarela'
  | 'acrilico'
  | 'oleo';
type SizeId = '13x18' | '20x25' | '20x30' | '30x40' | '40x50';
type FondoId = 'limpio' | 'difuminado' | 'detallado';

interface TecnicaOption {
  id: TecnicaId;
  nombre: string;
  disciplina: DisciplinaRetrato;
  sub: string;
}

interface SizeOption {
  id: SizeId;
  label: string;
  refLabel: string;
  baseDibujo: number;
  baseAcuarela: number;
  baseAcrilicoOleo: number;
  extraPersonaDibujo: number;
  extraPersonaPintura: number;
  marcoExtra: number;
}

const TECNICAS: TecnicaOption[] = [
  { id: 'grafito', nombre: 'Lápiz / Grafito', disciplina: 'dibujo', sub: 'B/N · Escala de grises' },
  { id: 'carboncillo', nombre: 'Carboncillo', disciplina: 'dibujo', sub: 'B/N · Alto contraste' },
  { id: 'tinta_china', nombre: 'Tinta China', disciplina: 'dibujo', sub: 'B/N · Tramado y aguada' },
  { id: 'acuarela', nombre: 'Acuarela', disciplina: 'pintura', sub: 'Color · Papel algodón' },
  { id: 'acrilico', nombre: 'Acrílico', disciplina: 'pintura', sub: 'Color · Lienzo o papel' },
  { id: 'oleo', nombre: 'Óleo', disciplina: 'pintura', sub: 'Color · Lienzo sobre bastidor' },
];

// Tarifas calibradas con la tabla oficial de MarPled (A4 ~ 20x30 cm y A3 ~ 30x40 cm)
const SIZES: SizeOption[] = [
  {
    id: '13x18',
    label: '13 × 18 cm',
    refLabel: 'Formato íntimo',
    baseDibujo: 8,
    baseAcuarela: 15,
    baseAcrilicoOleo: 18,
    extraPersonaDibujo: 4,
    extraPersonaPintura: 10,
    marcoExtra: 10,
  },
  {
    id: '20x25',
    label: '20 × 25 cm',
    refLabel: 'Mediano clásico',
    baseDibujo: 10,
    baseAcuarela: 18,
    baseAcrilicoOleo: 22,
    extraPersonaDibujo: 5,
    extraPersonaPintura: 12,
    marcoExtra: 12,
  },
  {
    id: '20x30',
    label: '20 × 30 cm',
    refLabel: 'Equivalente A4',
    baseDibujo: 10,
    baseAcuarela: 20,
    baseAcrilicoOleo: 25,
    extraPersonaDibujo: 5,
    extraPersonaPintura: 15,
    marcoExtra: 14,
  },
  {
    id: '30x40',
    label: '30 × 40 cm',
    refLabel: 'Equivalente A3',
    baseDibujo: 20,
    baseAcuarela: 40,
    baseAcrilicoOleo: 50,
    extraPersonaDibujo: 10,
    extraPersonaPintura: 15,
    marcoExtra: 18,
  },
  {
    id: '40x50',
    label: '40 × 50 cm',
    refLabel: 'Gran formato',
    baseDibujo: 30,
    baseAcuarela: 60,
    baseAcrilicoOleo: 75,
    extraPersonaDibujo: 15,
    extraPersonaPintura: 22,
    marcoExtra: 24,
  },
];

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
  const [personas, setPersonas] = useState<number>(1);
  const [fondoId, setFondoId] = useState<FondoId>('limpio');
  const [conMarco, setConMarco] = useState<boolean>(false);

  const handleSelectDisciplina = (next: DisciplinaRetrato) => {
    setDisciplina(next);
    const firstOfGroup = TECNICAS.find((t) => t.disciplina === next);
    if (firstOfGroup) setTecnicaId(firstOfGroup.id);
  };

  const tecnicasVisibles = useMemo(
    () => TECNICAS.filter((t) => t.disciplina === disciplina),
    [disciplina]
  );

  const selectedTecnica = TECNICAS.find((t) => t.id === tecnicaId) || TECNICAS[0];
  const selectedSize = SIZES.find((s) => s.id === sizeId) || SIZES[2];
  const selectedFondo = FONDOS.find((f) => f.id === fondoId) || FONDOS[0];

  const calculo = useMemo(() => {
    const base =
      selectedTecnica.disciplina === 'dibujo'
        ? selectedSize.baseDibujo
        : selectedTecnica.id === 'acuarela'
        ? selectedSize.baseAcuarela
        : selectedSize.baseAcrilicoOleo;

    const personasExtraCount = Math.max(0, personas - 1);
    const costoPersonasExtra =
      personasExtraCount *
      (selectedTecnica.disciplina === 'dibujo'
        ? selectedSize.extraPersonaDibujo
        : selectedSize.extraPersonaPintura);

    const costoFondo = selectedFondo.extra;
    const costoMarco = conMarco ? selectedSize.marcoExtra : 0;
    const total = base + costoPersonasExtra + costoFondo + costoMarco;

    return { base, costoPersonasExtra, costoFondo, costoMarco, total };
  }, [selectedTecnica, selectedSize, personas, selectedFondo, conMarco]);

  const waUrl = useMemo(() => {
    const msg = `Hola MarPled, usé el cotizador de retratos en tu web y me gustaría encargar un retrato con estas cualidades:
• Disciplina: ${disciplina === 'dibujo' ? 'Dibujo (B/N)' : 'Pintura (Color)'}
• Técnica: ${selectedTecnica.nombre}
• Tamaño: ${selectedSize.label}
• Personas / rostros: ${personas}
• Fondo: ${selectedFondo.label}
• Enmarcado: ${conMarco ? 'Sí, con marco' : 'Sin marco'}
• Estimado calculado: $ ${calculo.total} USD

¿Podríamos confirmar disponibilidad y envío de fotos de referencia?`;
    return buildWhatsAppUrl(whatsappNumero, msg);
  }, [
    whatsappNumero,
    disciplina,
    selectedTecnica,
    selectedSize,
    personas,
    selectedFondo,
    conMarco,
    calculo.total,
  ]);

  return (
    <div className="cotizador-box" aria-label="Cotizador semiautomático de retratos">
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <div>
          <span className="eyebrow">
            <Calculator size={14} /> Cotizador Semiautomático
          </span>
          <h3 style={{ fontSize: '1.35rem', fontWeight: 500, marginTop: '0.25rem' }}>
            Calcula el valor aproximado de tu retrato
          </h3>
        </div>
        <a
          href="/assets/servicios/retratos/Infografía de Precios para RETRATOS.pdf"
          target="_blank"
          rel="noreferrer"
          className="btn btn-outline"
          style={{ padding: '0.45rem 0.95rem', fontSize: '0.8rem' }}
        >
          <FileText size={14} /> Ver infografía de precios (PDF)
        </a>
      </div>

      <div className="cotizador-grid">
        {/* Columna izquierda: selección de cualidades */}
        <div>
          {/* Paso 1: Disciplina y Técnica */}
          <div className="cotizador-step">
            <span className="cotizador-step-title">1. Elige la disciplina y técnica</span>
            <div className="cotizador-group-row">
              <button
                type="button"
                className={`cotizador-chip ${disciplina === 'dibujo' ? 'active' : ''}`}
                onClick={() => handleSelectDisciplina('dibujo')}
              >
                <span className="cotizador-chip-main">Dibujo</span>
                <span className="cotizador-chip-sub">Grafito, Carboncillo, Tinta China</span>
              </button>
              <button
                type="button"
                className={`cotizador-chip ${disciplina === 'pintura' ? 'active' : ''}`}
                onClick={() => handleSelectDisciplina('pintura')}
              >
                <span className="cotizador-chip-main">Pintura</span>
                <span className="cotizador-chip-sub">Acuarela, Acrílico, Óleo</span>
              </button>
            </div>

            <div className="cotizador-option-grid">
              {tecnicasVisibles.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`cotizador-chip ${tecnicaId === t.id ? 'active' : ''}`}
                  onClick={() => setTecnicaId(t.id)}
                >
                  <span className="cotizador-chip-main">{t.nombre}</span>
                  <span className="cotizador-chip-sub">{t.sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Paso 2: Tamaño */}
          <div className="cotizador-step">
            <span className="cotizador-step-title">2. Selecciona el tamaño (cm)</span>
            <div className="cotizador-option-grid">
              {SIZES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`cotizador-chip ${sizeId === s.id ? 'active' : ''}`}
                  onClick={() => setSizeId(s.id)}
                >
                  <span className="cotizador-chip-main">{s.label}</span>
                  <span className="cotizador-chip-sub">{s.refLabel}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Paso 3: Cantidad de personas y acabados */}
          <div className="cotizador-step" style={{ marginBottom: 0 }}>
            <span className="cotizador-step-title">3. Personas, fondo y enmarcado</span>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '0.75rem',
              }}
            >
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', marginBottom: '0.4rem' }}>
                  Número de personas / rostros
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {[1, 2, 3, 4, 5, 6].map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`filter-pill ${personas === num ? 'active' : ''}`}
                      style={{ flex: 1, padding: '0.45rem 0.4rem', textAlign: 'center' }}
                      onClick={() => setPersonas(num)}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', marginBottom: '0.4rem' }}>
                  Tipo de fondo
                </div>
                <select
                  className="form-select"
                  value={fondoId}
                  onChange={(e) => setFondoId(e.target.value as FondoId)}
                >
                  {FONDOS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label} {f.extra > 0 ? `(+$${f.extra})` : '(Incluido)'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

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
                onChange={(e) => setConMarco(e.target.checked)}
                style={{ accentColor: '#1f7a73' }}
              />
              Incluir enmarcado artesanal (+$ {selectedSize.marcoExtra} USD)
            </label>
          </div>
        </div>

        {/* Columna derecha: resumen y botón a WhatsApp */}
        <aside className="cotizador-summary">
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
              <strong>{selectedSize.label}</strong>
            </li>
            <li>
              <span>
                Personas ({personas} {personas === 1 ? 'rostro' : 'rostros'})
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
          >
            <MessageCircle size={17} /> Enviar cotización por WhatsApp
          </a>
        </aside>
      </div>
    </div>
  );
};
