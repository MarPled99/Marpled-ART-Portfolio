import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Calendar,
  ImagePlus,
  MapPin,
  MessageCircle,
  Paintbrush,
  Trash2,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../lib/supabase';
import { playBubblePop } from '../utils/uiSound';
import './CotizadorRetratos.css';

type ZonaAltura = 'calle' | 'elevada';
type EquipoAltura = 'ninguno' | 'escalera' | 'andamios';

interface NivelDetalleOption {
  nivel: 1 | 2 | 3 | 4 | 5;
  titulo: string;
  desc: string;
  multiplicador: number;
}

const PRECIO_BASE_M2 = 7; // $7 USD por metro cuadrado

const NIVELES_DETALLE: NivelDetalleOption[] = [
  { nivel: 1, titulo: 'Colores planos', desc: 'Formas limpias y bloques de color', multiplicador: 1.0 },
  { nivel: 2, titulo: 'Ilustrativo', desc: 'Líneas definidas y sombras suaves', multiplicador: 1.2 },
  { nivel: 3, titulo: 'Intermedio', desc: 'Volumen, texturas y matices', multiplicador: 1.45 },
  { nivel: 4, titulo: 'Alto detalle', desc: 'Composición compleja y capas', multiplicador: 1.75 },
  {
    nivel: 5,
    titulo: 'Muy realista',
    desc: 'Máximo realismo y múltiples detalles',
    multiplicador: 2.1,
  },
];

interface CotizadorMuralesProps {
  whatsappNumero: string;
}

export const CotizadorMurales: React.FC<CotizadorMuralesProps> = ({ whatsappNumero }) => {
  const [anchoM, setAnchoM] = useState<number>(4);
  const [altoM, setAltoM] = useState<number>(2.5);
  const [ideaResumen, setIdeaResumen] = useState<string>('');
  const [ideaDescripcion, setIdeaDescripcion] = useState<string>('');
  const [nivelDetalle, setNivelDetalle] = useState<1 | 2 | 3 | 4 | 5>(2);
  const [zonaAltura, setZonaAltura] = useState<ZonaAltura>('calle');
  const [ubicacionGeo, setUbicacionGeo] = useState<string>('');
  const [equipoAltura, setEquipoAltura] = useState<EquipoAltura>('ninguno');
  const [tieneFechaEspecifica, setTieneFechaEspecifica] = useState<boolean>(false);
  const [fechaEntrega, setFechaEntrega] = useState<string>('');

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

  // Previsualizaciones locales de imagen de referencia e imagen del muro
  const [refImgName, setRefImgName] = useState<string>('');
  const [refImgPreview, setRefImgPreview] = useState<string | null>(null);
  const [muroImgName, setMuroImgName] = useState<string>('');
  const [muroImgPreview, setMuroImgPreview] = useState<string | null>(null);

  const handleImagePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'referencia' | 'muro'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (target === 'referencia') {
        setRefImgName(file.name);
        setRefImgPreview(dataUrl);
      } else {
        setMuroImgName(file.name);
        setMuroImgPreview(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const selectedNivel =
    NIVELES_DETALLE.find((n) => n.nivel === nivelDetalle) || NIVELES_DETALLE[0];

  const calculo = useMemo(() => {
    const w = Math.max(0.5, Number(anchoM) || 0);
    const h = Math.max(0.5, Number(altoM) || 0);
    const m2 = Number((w * h).toFixed(2));
    const baseM2 = m2 * PRECIO_BASE_M2;
    const subtotalDetalle = baseM2 * selectedNivel.multiplicador;
    const extraDetalle = Math.max(0, subtotalDetalle - baseM2);

    const extraAltura = zonaAltura === 'elevada' ? Math.round(m2 * 1.5) : 0;
    const extraEquipo =
      equipoAltura === 'andamios' ? 35 : equipoAltura === 'escalera' ? 12 : 0;

    const total = Math.round(subtotalDetalle + extraAltura + extraEquipo);
    return {
      m2,
      baseM2: Math.round(baseM2),
      extraDetalle: Math.round(extraDetalle),
      extraAltura,
      extraEquipo,
      total,
    };
  }, [anchoM, altoM, selectedNivel, zonaAltura, equipoAltura]);

  const waUrl = useMemo(() => {
    const equipoLabel =
      equipoAltura === 'andamios'
        ? 'Sí, se requieren andamios'
        : equipoAltura === 'escalera'
        ? 'Sí, se requiere escalera'
        : 'No se requiere equipo de altura';

    const fotosNote =
      refImgName || muroImgName
        ? `\n• Fotos listas para adjuntar aquí en WhatsApp: ${[
            refImgName ? `Referencia (${refImgName})` : '',
            muroImgName ? `Muro (${muroImgName})` : '',
          ]
            .filter(Boolean)
            .join(' y ')}`
        : '';

    const msg = `Hola MarPled, usé el cotizador de murales en tu web y me gustaría cotizar un mural con estos datos:
• Medidas del muro: ${anchoM} m × ${altoM} m (${calculo.m2} m²)
• Nivel de detalle: ${selectedNivel.nivel}/5 (${selectedNivel.titulo})
• Idea / temática: ${ideaResumen.trim() || 'Por definir'}
• Descripción: ${ideaDescripcion.trim() || 'Sin descripción adicional'}
• Zona del muro: ${zonaAltura === 'elevada' ? 'Zona alta / elevada' : 'En la calle / nivel de piso'}
• Ubicación geográfica: ${ubicacionGeo.trim() || 'Por confirmar'}
• Andamios / escaleras: ${equipoLabel}
• Fecha de entrega específica: ${
      tieneFechaEspecifica && fechaEntrega ? fechaEntrega : 'Flexible / por coordinar'
    }${fotosNote}
• Estimado referencial: $ ${calculo.total} USD (tarifa base $7/m²)

¿Podemos coordinar una revisión del muro y detalles finales?`;

    return buildWhatsAppUrl(whatsappNumero, msg);
  }, [
    whatsappNumero,
    anchoM,
    altoM,
    calculo.m2,
    calculo.total,
    selectedNivel,
    ideaResumen,
    ideaDescripcion,
    zonaAltura,
    ubicacionGeo,
    equipoAltura,
    tieneFechaEspecifica,
    fechaEntrega,
    refImgName,
    muroImgName,
  ]);

  return (
    <div className="cotizador-box" aria-label="Cotizador semiautomático de murales">
      <div className="cotizador-header">
        <div>
          <span className="eyebrow">
            <Calculator size={14} /> Cotizador Semiautomático de Murales
          </span>
          <h3 className="cotizador-title">Calcula el valor aproximado de tu mural</h3>
        </div>
        <span
          className="badge badge-disponible"
          style={{ fontSize: '0.76rem', padding: '0.35rem 0.75rem' }}
        >
          <Paintbrush size={13} /> Base $ {PRECIO_BASE_M2} USD / m²
        </span>
      </div>

      {/* Nota técnica solicitada sobre acrílico, sellador y tiempo proporcional */}
      <p className="cotizador-subtitle-note">
        Todos los murales son realizados con <strong>pintura acrílica</strong> y una{' '}
        <strong>capa de sellador protector</strong> para mayor durabilidad. El{' '}
        <strong>tiempo de realización es directamente proporcional al precio del mural</strong>, su
        superficie en m² y el nivel de detalle elegido.
      </p>

      <div className="cotizador-grid">
        {/* Columna izquierda */}
        <div>
          {/* 1. Medidas del muro y multiplicador automático de m² */}
          <div className="cotizador-step">
            <span className="cotizador-step-title">1. Medidas del muro (metros cuadrados)</span>
            <div className="cotizador-two-col">
              <div>
                <label className="cotizador-field-label" htmlFor="mural-ancho">
                  Ancho del muro (metros)
                </label>
                <input
                  id="mural-ancho"
                  type="number"
                  step="0.1"
                  min={0.5}
                  max={100}
                  className="form-input"
                  value={anchoM}
                  onChange={(e) => setAnchoM(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="cotizador-field-label" htmlFor="mural-alto">
                  Alto del muro (metros)
                </label>
                <input
                  id="mural-alto"
                  type="number"
                  step="0.1"
                  min={0.5}
                  max={50}
                  className="form-input"
                  value={altoM}
                  onChange={(e) => setAltoM(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="cotizador-m2-badge">
              Superficie total automática: {calculo.m2} m² (Base: $ {calculo.baseM2} USD)
            </div>
            {isMobile && mobileStep === 1 && (
              <button
                type="button"
                className="cotizador-mobile-next"
                onClick={() => {
                  playBubblePop();
                  setMobileStep(2);
                }}
              >
                Continuar: elegir nivel de detalle ↓
              </button>
            )}
          </div>

          {/* 2. Nivel de detalle (1 al 5) */}
          {visibleStep >= 2 && (
          <div className="cotizador-step cotizador-step-reveal">
            <span className="cotizador-step-title">
              2. Nivel de detalle del mural (1 = colores planos · 5 = muy realista)
            </span>
            <div className="cotizador-level-grid">
              {NIVELES_DETALLE.map((n) => (
                <button
                  key={n.nivel}
                  type="button"
                  className={`cotizador-chip ${nivelDetalle === n.nivel ? 'active' : ''}`}
                  style={{
                    textAlign: 'center',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0.6rem 0.3rem',
                  }}
                  onClick={() => {
                    playBubblePop();
                    setNivelDetalle(n.nivel);
                    setMobileStep((s) => Math.max(s, 3));
                  }}
                >
                  <span
                    className="cotizador-discipline-main"
                    style={{ fontSize: 'clamp(1.08rem, 2.5vw, 1.25rem)' }}
                  >
                    {n.nivel}
                  </span>
                  <span className="cotizador-level-label">{n.titulo}</span>
                </button>
              ))}
            </div>
            <p className="cotizador-note">
              Nivel {selectedNivel.nivel}/5 — <strong>{selectedNivel.titulo}:</strong>{' '}
              {selectedNivel.desc}.
            </p>
          </div>
          )}

          {/* 3. Idea, descripción y fotos (referencia + muro) */}
          {visibleStep >= 3 && (
          <div className="cotizador-step cotizador-step-reveal">
            <span className="cotizador-step-title">
              3. Idea del mural, descripción e imágenes
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label className="cotizador-field-label" htmlFor="mural-idea">
                  ¿Qué te gustaría pintar? (Idea principal)
                </label>
                <input
                  id="mural-idea"
                  type="text"
                  className="form-input"
                  value={ideaResumen}
                  onChange={(e) => setIdeaResumen(e.target.value)}
                  placeholder="Ej. Fauna andina, retrato surrealista, vegetación, lettering..."
                />
              </div>
              <div>
                <label className="cotizador-field-label" htmlFor="mural-desc">
                  Descripción de la idea y colores deseados
                </label>
                <textarea
                  id="mural-desc"
                  rows={3}
                  className="form-textarea"
                  value={ideaDescripcion}
                  onChange={(e) => setIdeaDescripcion(e.target.value)}
                  placeholder="Cuéntame detalles del concepto, estilo, paleta de colores o elementos clave..."
                />
              </div>

              <div className="cotizador-two-col">
                <div className="cotizador-upload-card">
                  <span className="cotizador-field-label" style={{ marginBottom: 0 }}>
                    Imagen de referencia (opcional)
                  </span>
                  <label className="cotizador-upload-btn">
                    <ImagePlus size={15} />
                    <span>{refImgName ? 'Cambiar referencia' : 'Subir imagen de referencia'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImagePick(e, 'referencia')}
                      style={{ display: 'none' }}
                    />
                  </label>
                  {refImgPreview && (
                    <div style={{ position: 'relative' }}>
                      <img
                        src={refImgPreview}
                        alt="Referencia del mural"
                        className="cotizador-upload-preview"
                      />
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{
                          position: 'absolute',
                          top: 6,
                          right: 6,
                          background: 'rgba(0,0,0,0.72)',
                          borderRadius: 6,
                          padding: '0.25rem',
                        }}
                        onClick={() => {
                          setRefImgName('');
                          setRefImgPreview(null);
                        }}
                        aria-label="Quitar imagen de referencia"
                      >
                        <Trash2 size={14} color="#f87171" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="cotizador-upload-card">
                  <span className="cotizador-field-label" style={{ marginBottom: 0 }}>
                    Foto del muro a pintarse (opcional)
                  </span>
                  <label className="cotizador-upload-btn">
                    <ImagePlus size={15} />
                    <span>{muroImgName ? 'Cambiar foto del muro' : 'Subir foto del muro'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImagePick(e, 'muro')}
                      style={{ display: 'none' }}
                    />
                  </label>
                  {muroImgPreview && (
                    <div style={{ position: 'relative' }}>
                      <img
                        src={muroImgPreview}
                        alt="Foto del muro"
                        className="cotizador-upload-preview"
                      />
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{
                          position: 'absolute',
                          top: 6,
                          right: 6,
                          background: 'rgba(0,0,0,0.72)',
                          borderRadius: 6,
                          padding: '0.25rem',
                        }}
                        onClick={() => {
                          setMuroImgName('');
                          setMuroImgPreview(null);
                        }}
                        aria-label="Quitar foto del muro"
                      >
                        <Trash2 size={14} color="#f87171" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {(refImgName || muroImgName) && (
                <p className="cotizador-note" style={{ marginTop: 0 }}>
                  Imágenes cargadas para vista previa. Al abrir WhatsApp, adjúntalas directo en el
                  chat para revisarlas contigo.
                </p>
              )}
              {isMobile && mobileStep === 3 && (
                <button
                  type="button"
                  className="cotizador-mobile-next"
                  onClick={() => {
                    playBubblePop();
                    setMobileStep(4);
                  }}
                >
                  Continuar: ubicación y cálculo final ↓
                </button>
              )}
            </div>
          </div>
          )}

          {/* 4. Ubicación, altura, andamios/escaleras y fecha */}
          {visibleStep >= 4 && (
          <div className="cotizador-step cotizador-step-reveal" style={{ marginBottom: 0 }}>
            <span className="cotizador-step-title">
              4. Ubicación del muro, equipo de altura y fecha de entrega
            </span>

            <div className="cotizador-group-row">
              <button
                type="button"
                className={`cotizador-discipline-chip ${zonaAltura === 'calle' ? 'active' : ''}`}
                onClick={() => {
                  playBubblePop();
                  setZonaAltura('calle');
                }}
              >
                <span className="cotizador-discipline-main">En la calle / piso</span>
                <span className="cotizador-discipline-sub">Acceso directo a nivel de suelo</span>
              </button>
              <button
                type="button"
                className={`cotizador-discipline-chip ${zonaAltura === 'elevada' ? 'active' : ''}`}
                onClick={() => {
                  playBubblePop();
                  setZonaAltura('elevada');
                }}
              >
                <span className="cotizador-discipline-main">Zona alta / elevada</span>
                <span className="cotizador-discipline-sub">Fachada alta, terraza o doble altura</span>
              </button>
            </div>

            <div className="cotizador-two-col" style={{ marginBottom: '0.8rem' }}>
              <div>
                <label className="cotizador-field-label" htmlFor="mural-ubicacion">
                  <MapPin size={13} style={{ display: 'inline', marginRight: 4 }} />
                  Ubicación geográfica (sector / ciudad)
                </label>
                <input
                  id="mural-ubicacion"
                  type="text"
                  className="form-input"
                  value={ubicacionGeo}
                  onChange={(e) => setUbicacionGeo(e.target.value)}
                  placeholder="Ej. Sur de Quito, Cumbayá, Centro Histórico..."
                />
              </div>

              <div>
                <label className="cotizador-field-label" htmlFor="mural-equipo">
                  ¿Necesita llevar andamios o escaleras?
                </label>
                <select
                  id="mural-equipo"
                  className="form-select"
                  value={equipoAltura}
                  onChange={(e) => setEquipoAltura(e.target.value as EquipoAltura)}
                >
                  <option value="ninguno">No se requiere</option>
                  <option value="escalera">Sí, llevar escalera (+$12)</option>
                  <option value="andamios">Sí, llevar andamios (+$35)</option>
                </select>
              </div>
            </div>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.55rem',
                fontSize: '0.88rem',
                color: 'var(--ink-primary)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={tieneFechaEspecifica}
                onChange={(e) => setTieneFechaEspecifica(e.target.checked)}
                style={{ accentColor: '#1f7a73', width: 16, height: 16 }}
              />
              <Calendar size={15} color="#2ea399" />
              Necesito una fecha de entrega específica
            </label>

            {tieneFechaEspecifica && (
              <div style={{ marginTop: '0.65rem', maxWidth: '260px' }}>
                <label className="cotizador-field-label" htmlFor="mural-fecha">
                  Fecha límite deseada
                </label>
                <input
                  id="mural-fecha"
                  type="date"
                  className="form-input"
                  value={fechaEntrega}
                  onChange={(e) => setFechaEntrega(e.target.value)}
                />
              </div>
            )}
          </div>
          )}
        </div>

        {/* Columna derecha: resumen */}
        {visibleStep >= 4 && (
        <aside className="cotizador-summary cotizador-step-reveal">
          <div>
            <span className="eyebrow" style={{ fontSize: '0.68rem' }}>
              Estimado del Mural
            </span>
            <div className="cotizador-price-display">$ {calculo.total} USD</div>
            <p style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>
              Incluye pintura acrílica y capa de sellador. Sujeto a inspección final del estado del
              muro y movilización.
            </p>
          </div>

          <ul className="cotizador-breakdown">
            <li>
              <span>
                Superficie ({calculo.m2} m² × ${PRECIO_BASE_M2})
              </span>
              <strong>$ {calculo.baseM2}</strong>
            </li>
            <li>
              <span>
                Nivel de detalle ({selectedNivel.nivel}/5 · {selectedNivel.titulo})
              </span>
              <strong>{calculo.extraDetalle > 0 ? `+$ ${calculo.extraDetalle}` : 'Base'}</strong>
            </li>
            <li>
              <span>Zona ({zonaAltura === 'elevada' ? 'Alta / elevada' : 'Calle / piso'})</span>
              <strong>{calculo.extraAltura > 0 ? `+$ ${calculo.extraAltura}` : 'Incluido'}</strong>
            </li>
            <li>
              <span>Andamios / escaleras</span>
              <strong>{calculo.extraEquipo > 0 ? `+$ ${calculo.extraEquipo}` : 'No requiere'}</strong>
            </li>
            <li>
              <span>Entrega</span>
              <strong>
                {tieneFechaEspecifica && fechaEntrega ? fechaEntrega : 'Proporcional al mural'}
              </strong>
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
