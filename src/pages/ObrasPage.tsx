import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { buildWhatsAppUrl, formatUsd } from '../lib/supabase';
import { fetchObrasFromSupabase } from '../services/supabaseService';
import { CategoriaObra, Obra } from '../types/database';
import { KineticText } from '../components/KineticText';
import './ObrasPage.css';

type SortOption =
  | 'curatorial'
  | 'anio_desc'
  | 'anio_asc'
  | 'disciplina'
  | 'nombre_asc'
  | 'disponibilidad'
  | 'precio_asc';

function getSortableMinPrice(obra: Obra): number {
  if (obra.categoria === 'prints') {
    const preciosActivos = (obra.print_medidas || [])
      .filter(
        (m) =>
          m.disponible &&
          m.medida.trim().length > 0 &&
          m.precio !== null &&
          m.precio !== undefined
      )
      .map((m) => Number(m.precio));
    if (preciosActivos.length > 0) {
      return Math.min(...preciosActivos);
    }
  }
  return obra.precio !== null && obra.precio !== undefined
    ? Number(obra.precio)
    : Number.POSITIVE_INFINITY;
}

const CATEGORY_LABELS: Record<'todas' | CategoriaObra, string> = {
  todas: 'Todas las Obras',
  dibujo: 'Dibujo',
  pintura: 'Pintura',
  grabado: 'Grabado',
  prints: 'Prints',
};

export const ObrasPage: React.FC = () => {
  const { categoria } = useParams<{ categoria?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { obras, config, registrarPedido } = useSiteData();

  const activeCategory: 'todas' | CategoriaObra =
    categoria === 'dibujo' ||
    categoria === 'pintura' ||
    categoria === 'grabado' ||
    categoria === 'prints'
      ? categoria
      : 'todas';

  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('curatorial');
  const [filteredObras, setFilteredObras] = useState<Obra[]>(obras);
  const [loadingObras, setLoadingObras] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selectedObra, setSelectedObra] = useState<Obra | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [wantFrameOption, setWantFrameOption] = useState<boolean>(false);
  const [selectedPrintMedidaIdx, setSelectedPrintMedidaIdx] = useState<number>(0);
  const [selectedPrintPapelIdx, setSelectedPrintPapelIdx] = useState<number | null>(null);

  const loadObras = useCallback(async () => {
    setLoadingObras(true);
    setFetchError(null);
    const result = await fetchObrasFromSupabase({
      disciplina: activeCategory,
      soloDisponibles: onlyAvailable,
    });
    setFilteredObras(result.data);
    setFetchError(result.error);
    setLoadingObras(false);
  }, [activeCategory, onlyAvailable]);

  useEffect(() => {
    void loadObras();
  }, [loadObras]);

  // Modal de compra rápida
  const [buyModalOpen, setBuyModalOpen] = useState(false);
  const [nombreCliente, setNombreCliente] = useState('');
  const [contactoCliente, setContactoCliente] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);

  const initObraSelection = useCallback((obra: Obra) => {
    setSelectedObra(obra);
    setQuantity(1);
    setWantFrameOption(false);
    setSelectedPrintMedidaIdx(0);
    setSelectedPrintPapelIdx(null);
    setActiveImage(obra.imagen_principal);
  }, []);

  // Abrir ficha automáticamente si viene ?obra=<id> (por ejemplo desde la espiral 3D)
  useEffect(() => {
    const obraId = searchParams.get('obra');
    if (obraId && selectedObra?.id !== obraId) {
      const found =
        filteredObras.find((o) => o.id === obraId) ||
        obras.find((o) => o.id === obraId);
      if (found) {
        initObraSelection(found);
      }
    }
  }, [filteredObras, obras, searchParams, selectedObra?.id, initObraSelection]);

  const openFicha = (obra: Obra) => {
    initObraSelection(obra);
    setOrderFeedback(null);
    setSearchParams({ obra: obra.id });
  };

  const closeFicha = () => {
    setSelectedObra(null);
    setBuyModalOpen(false);
    setOrderFeedback(null);
    setSearchParams({});
  };

  // Medidas y papeles activos para Prints (solo medidas marcadas como disponibles)
  const activePrintMedidas =
    selectedObra?.categoria === 'prints'
      ? (selectedObra.print_medidas || []).filter(
          (m) => m.disponible && m.medida.trim().length > 0
        )
      : [];
  const activePrintPapeles =
    selectedObra?.categoria === 'prints'
      ? (selectedObra.print_papeles || []).filter((p) => p.nombre.trim().length > 0)
      : [];

  const chosenPrintMedida = activePrintMedidas[selectedPrintMedidaIdx] || null;
  const chosenPrintPapel =
    selectedPrintPapelIdx !== null ? activePrintPapeles[selectedPrintPapelIdx] || null : null;

  const computeEffectivePrice = (): number | null => {
    if (!selectedObra) return null;
    if (!selectedObra.enmarcado && wantFrameOption && selectedObra.precio_con_marco) {
      return selectedObra.precio_con_marco;
    }
    if (chosenPrintPapel?.precio !== null && chosenPrintPapel?.precio !== undefined) {
      return Number(chosenPrintPapel.precio);
    }
    const basePrice =
      chosenPrintMedida?.precio !== null && chosenPrintMedida?.precio !== undefined
        ? chosenPrintMedida.precio
        : selectedObra.precio;
    if (basePrice === null || basePrice === undefined) return null;
    const paperExtra = chosenPrintPapel?.precio_extra ? Number(chosenPrintPapel.precio_extra) : 0;
    return basePrice + paperExtra;
  };

  const effectivePrice = computeEffectivePrice();
  const effectiveDimensiones =
    chosenPrintPapel?.medida?.trim() ||
    chosenPrintMedida?.medida ||
    selectedObra?.dimensiones ||
    'Por confirmar';
  const effectiveSoporte = chosenPrintPapel?.nombre || selectedObra?.soporte || '';

  const handleConfirmPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedObra) return;

    setSubmitting(true);
    setOrderFeedback(null);

    const activePrice = effectivePrice;
    const isSpecialEdition = chosenPrintPapel !== null;
    const editionName = isSpecialEdition
      ? `Special Edition: ${chosenPrintPapel.nombre}`
      : activePrintPapeles.length > 0
      ? `Edición normal (${selectedObra.soporte || 'Papel estándar'})`
      : '';
    const variantParts = [
      editionName,
      effectiveDimensiones ? `Medida: ${effectiveDimensiones}` : '',
    ].filter(Boolean);
    const variantLabel = variantParts.length > 0 ? ` [${variantParts.join(' · ')}]` : '';

    try {
      await registrarPedido({
        obra_id: selectedObra.id,
        obra_titulo: `${selectedObra.titulo}${variantLabel}`,
        cantidad: quantity,
        precio_unitario: activePrice,
        nombre_cliente: nombreCliente.trim(),
        contacto_cliente: contactoCliente.trim(),
        ciudad: ciudad.trim(),
      });

      const frameNote = selectedObra.enmarcado
        ? ' (Ya enmarcada)'
        : wantFrameOption && selectedObra.precio_con_marco
        ? ' (Con marco opcional)'
        : '';

      const editionWaNote = isSpecialEdition
        ? `, Special Edition: ${chosenPrintPapel.nombre}`
        : activePrintPapeles.length > 0
        ? `, Edición normal (${selectedObra.soporte || 'Papel estándar'})`
        : '';

      const waMessage = `Hola MarPled, vi tu página y me gustaría mayor información sobre la compra de la obra "${selectedObra.titulo}" (${selectedObra.tecnica}, ${effectiveDimensiones}${editionWaNote})${frameNote} - Cantidad: ${quantity}. Mi nombre es ${nombreCliente.trim()}.`;
      const waUrl = buildWhatsAppUrl(config.whatsapp_numero, waMessage);

      setOrderFeedback(
        'Reserva registrada como pendiente. Redirigiendo a WhatsApp para coordinar el pago y entrega...'
      );

      window.open(waUrl, '_blank', 'noopener,noreferrer');

      setTimeout(() => {
        setBuyModalOpen(false);
        setNombreCliente('');
        setContactoCliente('');
        setCiudad('');
      }, 900);
    } catch (err) {
      setOrderFeedback(
        err instanceof Error
          ? `No se pudo guardar en Supabase (${err.message}), pero puedes continuar por WhatsApp.`
          : 'Error al registrar la orden.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const allImages = selectedObra
    ? Array.from(
        new Set(
          [
            selectedObra.imagen_principal,
            ...activePrintPapeles.map((p) => p.imagen),
            ...(selectedObra.imagenes_detalle || []),
          ].filter(Boolean)
        )
      )
    : [];

  const sortedObras = useMemo(() => {
    const list = [...filteredObras];
    switch (sortBy) {
      case 'anio_desc':
        return list.sort((a, b) => (b.anio || 0) - (a.anio || 0));
      case 'anio_asc':
        return list.sort((a, b) => (a.anio || 0) - (b.anio || 0));
      case 'disciplina':
        return list.sort(
          (a, b) =>
            CATEGORY_LABELS[a.categoria].localeCompare(CATEGORY_LABELS[b.categoria], 'es') ||
            a.titulo.localeCompare(b.titulo, 'es')
        );
      case 'nombre_asc':
        return list.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
      case 'disponibilidad':
        return list.sort((a, b) => {
          const rankA = a.estado === 'disponible' && a.stock > 0 ? 0 : 1;
          const rankB = b.estado === 'disponible' && b.stock > 0 ? 0 : 1;
          return rankA - rankB || a.titulo.localeCompare(b.titulo, 'es');
        });
      case 'precio_asc':
        return list.sort((a, b) => getSortableMinPrice(a) - getSortableMinPrice(b));
      case 'curatorial':
      default:
        return list;
    }
  }, [filteredObras, sortBy]);

  return (
    <main className="page-shell">
      <div className="container">
        <header className="catalog-header">
          <div>
            <span className="eyebrow">
              <KineticText text="Catálogo Museístico" variant="subtitle" />
            </span>
            <h1 className="section-title" style={{ marginTop: '0.6rem' }}>
              <KineticText text={CATEGORY_LABELS[activeCategory]} variant="title" />
            </h1>
            <p className="section-lead" style={{ marginTop: '0.75rem' }}>
              <KineticText
                text="Obra original en pintura, dibujo, grabado y prints en ediciones únicas y seriadas. Todos los precios están expresados en dólares estadounidenses (USD)."
                variant="subtitle"
              />
            </p>
          </div>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.55rem',
              fontSize: '0.86rem',
              color: 'var(--ink-secondary)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              style={{ accentColor: '#1f7a73' }}
            />
            Mostrar solo disponibles
          </label>
        </header>

        {/* Filtros por subruta + Organizador de obras */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            marginBottom: '2.2rem',
          }}
        >
          <nav
            className="filter-bar"
            aria-label="Filtrar obras por disciplina"
            style={{ marginBottom: 0 }}
          >
            <Link
              to="/obras"
              className={`filter-pill ${activeCategory === 'todas' ? 'active' : ''}`}
            >
              Todas ({obras.length})
            </Link>
            {(['dibujo', 'pintura', 'grabado', 'prints'] as CategoriaObra[]).map((cat) => {
              const count = obras.filter((o) => o.categoria === cat).length;
              return (
                <Link
                  key={cat}
                  to={`/obras/${cat}`}
                  className={`filter-pill ${activeCategory === cat ? 'active' : ''}`}
                >
                  {CATEGORY_LABELS[cat]} ({count})
                </Link>
              );
            })}
          </nav>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.55rem',
              fontSize: '0.82rem',
              color: 'var(--ink-secondary)',
            }}
          >
            <ArrowUpDown size={15} color="#2ea399" />
            <span>Ordenar por:</span>
            <select
              className="form-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Ordenar obras"
              style={{
                width: 'auto',
                minWidth: '215px',
                padding: '0.45rem 0.85rem',
                fontSize: '0.82rem',
                borderRadius: '999px',
              }}
            >
              <option value="curatorial">Orden curatorial</option>
              <option value="anio_desc">Año de creación (más reciente)</option>
              <option value="anio_asc">Año de creación (más antiguo)</option>
              <option value="disciplina">Disciplina (A–Z)</option>
              <option value="nombre_asc">Nombre alfabéticamente (A–Z)</option>
              <option value="disponibilidad">Disponibilidad (disponibles primero)</option>
              <option value="precio_asc">Precio (menor a mayor)</option>
            </select>
          </label>
        </div>

        {/* Mensaje amigable si falla la conexión con Supabase */}
        {fetchError && (
          <div
            role="alert"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              padding: '1rem 1.25rem',
              marginBottom: '1.75rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(217, 164, 65, 0.12)',
              border: '1px solid rgba(217, 164, 65, 0.42)',
              color: '#f4cf80',
              fontSize: '0.88rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <AlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{fetchError}</span>
            </div>
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: '0.4rem 0.9rem', fontSize: '0.8rem' }}
              onClick={() => void loadObras()}
            >
              <RefreshCw size={14} /> Reintentar
            </button>
          </div>
        )}

        {/* Estado de carga o Grid de obras */}
        {loadingObras ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              padding: '4.5rem 1rem',
              color: 'var(--ink-secondary)',
              fontSize: '0.96rem',
            }}
          >
            <Loader2 size={22} color="#2ea399" style={{ animation: 'spin 1s linear infinite' }} />
            <span>Cargando obras desde Supabase...</span>
          </div>
        ) : sortedObras.length === 0 ? (
          <p style={{ color: 'var(--ink-secondary)', padding: '3rem 0' }}>
            No hay obras registradas en esta categoría por el momento.
          </p>
        ) : (
          <div className="obras-grid">
            {sortedObras.map((obra) => (
              <article
                key={obra.id}
                className="obra-card"
                onClick={() => openFicha(obra)}
              >
                <div className="obra-card-media">
                  <img src={obra.imagen_principal} alt={obra.titulo} loading="lazy" />
                  <span
                    className={`badge obra-card-status ${
                      obra.estado === 'disponible' ? 'badge-disponible' : 'badge-vendido'
                    }`}
                  >
                    {obra.estado === 'disponible' ? 'Disponible' : 'Vendido'}
                  </span>
                </div>
                <div className="obra-card-body">
                  <span className="obra-card-meta">
                    {obra.categoria} · {obra.anio}
                    {obra.es_seriada ? ` · Edición (${obra.stock} disp.)` : ' · Pieza única'}
                  </span>
                  <h2 className="obra-card-title">
                    <KineticText text={obra.titulo} variant="subtitle" />
                  </h2>
                  <p className="obra-card-tech">
                    {obra.tecnica} —{' '}
                    {obra.categoria === 'prints' &&
                    (obra.print_medidas || []).some((m) => m.disponible && m.medida.trim())
                      ? (obra.print_medidas || [])
                          .filter((m) => m.disponible && m.medida.trim())
                          .map((m) => m.medida)
                          .join(' · ')
                      : obra.dimensiones}
                  </p>
                  <div className="obra-card-footer">
                    <span>
                      {(() => {
                        if (obra.categoria === 'prints') {
                          const preciosActivos = (obra.print_medidas || [])
                            .filter(
                              (m) =>
                                m.disponible &&
                                m.medida.trim().length > 0 &&
                                m.precio !== null &&
                                m.precio !== undefined
                            )
                            .map((m) => Number(m.precio));
                          if (preciosActivos.length > 1) {
                            return `Desde ${formatUsd(Math.min(...preciosActivos))}`;
                          }
                          if (preciosActivos.length === 1) {
                            return formatUsd(preciosActivos[0]);
                          }
                        }
                        return formatUsd(obra.precio);
                      })()}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--petrol-glow)' }}>
                      Ver ficha →
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Modal Ficha Técnica Museística */}
      {selectedObra && !buyModalOpen && (
        <div
          className="modal-backdrop"
          onClick={closeFicha}
          role="dialog"
          aria-modal="true"
          aria-label={`Ficha técnica de ${selectedObra.titulo}`}
        >
          <div className="ficha-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ficha-gallery">
              <img
                src={activeImage || selectedObra.imagen_principal}
                alt={selectedObra.titulo}
                className="ficha-main-img"
              />
              {allImages.length > 1 && (
                <div className="ficha-thumbs">
                  {allImages.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`ficha-thumb ${activeImage === imgUrl ? 'active' : ''}`}
                      onClick={() => setActiveImage(imgUrl)}
                      aria-label={`Ver vista ${idx + 1}`}
                    >
                      <img src={imgUrl} alt={`${selectedObra.titulo} detalle ${idx + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="ficha-info">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  className={`badge ${
                    selectedObra.estado === 'disponible' ? 'badge-disponible' : 'badge-vendido'
                  }`}
                >
                  {selectedObra.estado === 'disponible' ? 'Disponible' : 'Vendido'}
                </span>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={closeFicha}
                  aria-label="Cerrar ficha"
                >
                  <X size={20} />
                </button>
              </div>

              <div>
                <span className="eyebrow">{selectedObra.categoria}</span>
                <h2 style={{ fontSize: '1.85rem', fontWeight: 400, marginTop: '0.3rem', lineHeight: 1.2 }}>
                  {selectedObra.titulo}
                </h2>
                <div style={{ fontSize: '1.35rem', fontWeight: 600, color: '#9be8e0', marginTop: '0.55rem' }}>
                  {formatUsd(effectivePrice)}
                </div>

                {/* Selector de Medidas disponibles para Prints (solo las activadas en /admin) */}
                {activePrintMedidas.length > 0 && (
                  <div style={{ marginTop: '0.85rem' }}>
                    <div className="spec-label" style={{ marginBottom: '0.45rem' }}>
                      Medidas disponibles
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      {activePrintMedidas.map((m, idx) => (
                        <button
                          key={`${m.medida}-${idx}`}
                          type="button"
                          className={`filter-pill ${
                            selectedPrintPapelIdx === null && selectedPrintMedidaIdx === idx
                              ? 'active'
                              : ''
                          }`}
                          style={{ padding: '0.38rem 0.85rem', fontSize: '0.78rem' }}
                          onClick={() => {
                            setSelectedPrintMedidaIdx(idx);
                            if (selectedPrintPapelIdx !== null) {
                              setSelectedPrintPapelIdx(null);
                              setActiveImage(selectedObra.imagen_principal);
                            }
                          }}
                        >
                          {m.medida}
                          {m.precio !== null && m.precio !== undefined
                            ? ` (${formatUsd(m.precio)})`
                            : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Selector de Edición estándar vs. Ediciones Especiales / Otros papeles */}
                {activePrintPapeles.length > 0 && (
                  <div style={{ marginTop: '0.85rem' }}>
                    <div className="spec-label" style={{ marginBottom: '0.45rem' }}>
                      Edición / Papel
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      <button
                        type="button"
                        className={`filter-pill ${selectedPrintPapelIdx === null ? 'active' : ''}`}
                        style={{ padding: '0.38rem 0.85rem', fontSize: '0.78rem' }}
                        onClick={() => {
                          setSelectedPrintPapelIdx(null);
                          setActiveImage(selectedObra.imagen_principal);
                        }}
                      >
                        Edición normal
                      </button>
                      {activePrintPapeles.map((papel, idx) => (
                        <button
                          key={`${papel.nombre}-${idx}`}
                          type="button"
                          className={`filter-pill ${selectedPrintPapelIdx === idx ? 'active' : ''}`}
                          style={{ padding: '0.38rem 0.85rem', fontSize: '0.78rem' }}
                          onClick={() => {
                            setSelectedPrintPapelIdx(idx);
                            setActiveImage(papel.imagen || selectedObra.imagen_principal);
                          }}
                        >
                          {papel.nombre}
                          {papel.medida?.trim() ? ` · ${papel.medida}` : ''}
                          {papel.precio !== null && papel.precio !== undefined
                            ? ` (${formatUsd(papel.precio)})`
                            : papel.precio_extra
                            ? ` (+${formatUsd(papel.precio_extra)})`
                            : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Selector opcional Con / Sin marco si la obra no está ya enmarcada y tiene precio con marco */}
                {!selectedObra.enmarcado && selectedObra.precio_con_marco ? (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                    <button
                      type="button"
                      className={`filter-pill ${!wantFrameOption ? 'active' : ''}`}
                      style={{ padding: '0.38rem 0.85rem', fontSize: '0.78rem' }}
                      onClick={() => setWantFrameOption(false)}
                    >
                      Sin marco ({formatUsd(selectedObra.precio)})
                    </button>
                    <button
                      type="button"
                      className={`filter-pill ${wantFrameOption ? 'active' : ''}`}
                      style={{ padding: '0.38rem 0.85rem', fontSize: '0.78rem' }}
                      onClick={() => setWantFrameOption(true)}
                    >
                      Con marco ({formatUsd(selectedObra.precio_con_marco)})
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="ficha-specs">
                <div>
                  <div className="spec-label">Año</div>
                  <div className="spec-value">{selectedObra.anio}</div>
                </div>
                <div>
                  <div className="spec-label">Técnica</div>
                  <div className="spec-value">{selectedObra.tecnica}</div>
                </div>
                <div>
                  <div className="spec-label">Soporte / Papel</div>
                  <div className="spec-value">{effectiveSoporte}</div>
                </div>
                <div>
                  <div className="spec-label">
                    {activePrintMedidas.length > 0 ? 'Medida seleccionada' : 'Medidas (sin marco)'}
                  </div>
                  <div className="spec-value">{effectiveDimensiones}</div>
                </div>
                <div>
                  <div className="spec-label">Enmarcado</div>
                  <div className="spec-value">
                    {selectedObra.enmarcado ? 'Sí (Incluye marco)' : 'No (Sin marco)'}
                  </div>
                </div>
                {(selectedObra.enmarcado || wantFrameOption) && selectedObra.dimensiones_con_marco && (
                  <div>
                    <div className="spec-label">Medidas con marco</div>
                    <div className="spec-value">{selectedObra.dimensiones_con_marco}</div>
                  </div>
                )}
                {selectedObra.serie && (
                  <div>
                    <div className="spec-label">Serie</div>
                    <div className="spec-value">{selectedObra.serie}</div>
                  </div>
                )}
                <div>
                  <div className="spec-label">Edición / Stock</div>
                  <div className="spec-value">
                    {selectedObra.es_seriada
                      ? `Seriada (${selectedObra.stock} disponibles)`
                      : 'Pieza única (1/1)'}
                  </div>
                </div>
              </div>

              {/* Numerador de cantidad (editable para seriadas, fijo en 1 para piezas únicas) */}
              {selectedObra.estado === 'disponible' && selectedObra.stock > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: 'auto' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span className="form-label" style={{ marginBottom: 0 }}>
                      Cantidad
                    </span>
                    {selectedObra.es_seriada ? (
                      <div className="qty-control">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          disabled={quantity <= 1}
                          aria-label="Disminuir cantidad"
                        >
                          <Minus size={14} />
                        </button>
                        <span style={{ minWidth: '24px', textAlign: 'center', fontWeight: 600 }}>
                          {quantity}
                        </span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() =>
                            setQuantity((q) => Math.min(selectedObra.stock, q + 1))
                          }
                          disabled={quantity >= selectedObra.stock}
                          aria-label="Aumentar cantidad"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                        1 (Pieza única)
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: '100%', padding: '0.9rem' }}
                    onClick={() => setBuyModalOpen(true)}
                  >
                    <ShoppingBag size={18} /> Comprar / Adquirir
                  </button>
                </div>
              ) : (
                <div
                  style={{
                    marginTop: 'auto',
                    padding: '1rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(245, 242, 235, 0.05)',
                    fontSize: '0.88rem',
                    color: 'var(--ink-muted)',
                  }}
                >
                  Esta obra ya forma parte de una colección privada. Puedes consultar por piezas
                  similares o encargos personalizados.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal rápido de datos del comprador antes de WhatsApp */}
      {selectedObra && buyModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setBuyModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Formulario de reserva de obra"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span className="eyebrow">Adquisición de Obra</span>
                <h3 style={{ fontSize: '1.45rem', fontWeight: 500, marginTop: '0.25rem' }}>
                  {selectedObra.titulo}
                </h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', marginTop: '0.25rem' }}>
                  Cantidad: {quantity} · {formatUsd(effectivePrice)} · {effectiveDimensiones}
                  {chosenPrintPapel
                    ? ` · Special Edition: ${chosenPrintPapel.nombre}`
                    : activePrintPapeles.length > 0
                    ? ` · Edición normal`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setBuyModalOpen(false)}
                aria-label="Volver a ficha"
              >
                <X size={20} />
              </button>
            </div>

            {/* Selector explícito Edición normal vs Special Edition dentro del modal de pedido */}
            {activePrintPapeles.length > 0 && (
              <div
                style={{
                  marginTop: '1rem',
                  padding: '0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(15, 61, 62, 0.2)',
                  border: '1px solid var(--border-petrol)',
                }}
              >
                <div className="spec-label" style={{ marginBottom: '0.45rem' }}>
                  Elige la edición para tu pedido
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  <button
                    type="button"
                    className={`filter-pill ${selectedPrintPapelIdx === null ? 'active' : ''}`}
                    style={{ padding: '0.36rem 0.8rem', fontSize: '0.78rem' }}
                    onClick={() => {
                      setSelectedPrintPapelIdx(null);
                      setActiveImage(selectedObra.imagen_principal);
                    }}
                  >
                    Edición normal
                  </button>
                  {activePrintPapeles.map((papel, idx) => (
                    <button
                      key={`buy-papel-${papel.nombre}-${idx}`}
                      type="button"
                      className={`filter-pill ${selectedPrintPapelIdx === idx ? 'active' : ''}`}
                      style={{ padding: '0.36rem 0.8rem', fontSize: '0.78rem' }}
                      onClick={() => {
                        setSelectedPrintPapelIdx(idx);
                        setActiveImage(papel.imagen || selectedObra.imagen_principal);
                      }}
                    >
                      Special Edition: {papel.nombre}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleConfirmPurchase} style={{ marginTop: '1.35rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="buyer-name">
                  Nombre completo *
                </label>
                <input
                  id="buyer-name"
                  className="form-input"
                  required
                  value={nombreCliente}
                  onChange={(e) => setNombreCliente(e.target.value)}
                  placeholder="Ej. María Fernanda Torres"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="buyer-contact">
                  Correo o Teléfono *
                </label>
                <input
                  id="buyer-contact"
                  className="form-input"
                  required
                  value={contactoCliente}
                  onChange={(e) => setContactoCliente(e.target.value)}
                  placeholder="Ej. +593 99 000 0000 / correo@ejemplo.com"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="buyer-city">
                  Ciudad *
                </label>
                <input
                  id="buyer-city"
                  className="form-input"
                  required
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                  placeholder="Ej. Quito, Ecuador"
                />
              </div>

              {orderFeedback && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.8rem',
                    marginBottom: '1rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(15, 61, 62, 0.45)',
                    border: '1px solid var(--border-petrol)',
                    fontSize: '0.86rem',
                  }}
                >
                  <CheckCircle2 size={18} color="#2ea399" />
                  <span>{orderFeedback}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '0.9rem' }}
                disabled={submitting}
              >
                {submitting ? 'Registrando reserva...' : 'Registrar y continuar en WhatsApp'}
              </button>
              <p
                style={{
                  fontSize: '0.76rem',
                  color: 'var(--ink-muted)',
                  marginTop: '0.75rem',
                  textAlign: 'center',
                }}
              >
                Tu solicitud se guarda como pendiente y el artista confirmará la venta y entrega
                directamente contigo por WhatsApp.
              </p>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};
