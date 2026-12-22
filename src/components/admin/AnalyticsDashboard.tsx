import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Globe,
  MapPin,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Smartphone,
  Users,
} from 'lucide-react';
import { EventoAnalitica } from '../../types/database';

type RangeKey = 'hoy' | '7d' | '30d' | 'todo';

interface AnalyticsDashboardProps {
  eventos: EventoAnalitica[];
  loading: boolean;
  errorMsg: string | null;
  onRefresh: () => void;
}

const ROUTE_LABELS: Record<string, string> = {
  '/': 'Inicio (Espiral 3D)',
  '/#statement': 'Inicio · Statement',
  '/obras': 'Obras Disponibles (Todas)',
  '/obras/dibujo': 'Obras · Dibujo',
  '/obras/pintura': 'Obras · Pintura',
  '/obras/grabado': 'Obras · Grabado',
  '/obras/prints': 'Obras · Prints',
  '/proyectos': 'Proyectos',
  '/proyectos/quito-quimera': 'Proyecto · Quito Quimera',
  '/servicios': 'Servicios Artísticos',
  '/servicios#murales': 'Servicios · Murales',
  '/servicios#retratos': 'Servicios · Retratos',
  '/servicios#tatuajes': 'Servicios · Tatuajes',
  '/servicios#digitalizacion-vhs': 'Servicios · Digitalización VHS',
  '/biografia': 'Biografía',
  '/mediagua-studio': 'Mediagua Studio',
  '/mediagua-studio#cursos': 'Mediagua · Cursos y Talleres',
  '/mediagua-studio#inscripcion': 'Mediagua · Inscripciones',
};

function formatRoute(ruta: string): string {
  return ROUTE_LABELS[ruta] || ruta;
}

function buildRankedList(values: string[], limit = 10): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  values.forEach((v) => {
    const key = v.trim() || '(Sin etiqueta)';
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  eventos,
  loading,
  errorMsg,
  onRefresh,
}) => {
  const [range, setRange] = useState<RangeKey>('7d');

  const filtered = useMemo(() => {
    if (range === 'todo') return eventos;
    const now = Date.now();
    const msMap: Record<Exclude<RangeKey, 'todo'>, number> = {
      hoy: 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000,
    };
    const cutoff = now - msMap[range];
    return eventos.filter((ev) => new Date(ev.created_at).getTime() >= cutoff);
  }, [eventos, range]);

  const stats = useMemo(() => {
    const pageviews = filtered.filter((e) => e.tipo === 'pageview');
    const clicks = filtered.filter((e) => e.tipo === 'click');
    const uniqueSessions = new Set(filtered.map((e) => e.session_id)).size;

    const sessionDevice = new Map<string, 'mobile' | 'desktop'>();
    filtered.forEach((e) => {
      if (!sessionDevice.has(e.session_id)) {
        sessionDevice.set(e.session_id, e.dispositivo === 'mobile' ? 'mobile' : 'desktop');
      }
    });
    const mobileSessions = Array.from(sessionDevice.values()).filter((d) => d === 'mobile').length;
    const mobilePct =
      uniqueSessions > 0 ? Math.round((mobileSessions / uniqueSessions) * 100) : 0;

    const topPages = buildRankedList(
      pageviews.map((e) => formatRoute(e.ruta)),
      10
    );
    const topClicks = buildRankedList(
      clicks.map((e) => e.elemento),
      12
    );

    // Origen y ubicación contados por sesión única para no inflar con cada clic
    const sessionRef = new Map<string, string>();
    const sessionLoc = new Map<string, string>();
    filtered.forEach((e) => {
      if (!sessionRef.has(e.session_id)) {
        sessionRef.set(e.session_id, e.referrer || 'Directo');
      }
      if (!sessionLoc.has(e.session_id) && e.ubicacion && e.ubicacion.trim()) {
        sessionLoc.set(e.session_id, e.ubicacion.trim());
      }
    });
    const topReferrers = buildRankedList(Array.from(sessionRef.values()), 8);
    const topLocations = buildRankedList(Array.from(sessionLoc.values()), 10);

    return {
      totalPageviews: pageviews.length,
      totalClicks: clicks.length,
      uniqueSessions,
      mobilePct,
      desktopPct: uniqueSessions > 0 ? 100 - mobilePct : 0,
      topPages,
      topClicks,
      topReferrers,
      topLocations,
    };
  }, [filtered]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Controles de rango y recarga */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          {(
            [
              ['hoy', 'Últimas 24h'],
              ['7d', 'Últimos 7 días'],
              ['30d', 'Últimos 30 días'],
              ['todo', 'Todo el historial'],
            ] as [RangeKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`filter-pill ${range === key ? 'active' : ''}`}
              style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
              onClick={() => setRange(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-outline"
          style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw size={14} /> {loading ? 'Actualizando...' : 'Actualizar tráfico'}
        </button>
      </div>

      {errorMsg && (
        <div
          style={{
            padding: '1rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(217, 164, 65, 0.12)',
            border: '1px solid rgba(217, 164, 65, 0.4)',
            color: '#f4cf80',
            fontSize: '0.88rem',
            lineHeight: 1.55,
          }}
        >
          <strong>Nota de configuración:</strong> {errorMsg}
        </div>
      )}

      {/* Tarjetas KPI principales */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '1rem',
        }}
      >
        <div
          style={{
            padding: '1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(12, 18, 18, 0.86)',
            border: '1px solid var(--border-petrol)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--petrol-glow)', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
            <Activity size={15} /> Visitas de página
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 600, marginTop: '0.35rem' }}>
            {stats.totalPageviews}
          </div>
        </div>

        <div
          style={{
            padding: '1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(12, 18, 18, 0.86)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--petrol-glow)', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
            <Users size={15} /> Sesiones únicas
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 600, marginTop: '0.35rem' }}>
            {stats.uniqueSessions}
          </div>
        </div>

        <div
          style={{
            padding: '1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(12, 18, 18, 0.86)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--petrol-glow)', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
            <MousePointerClick size={15} /> Clics totales
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 600, marginTop: '0.35rem' }}>
            {stats.totalClicks}
          </div>
        </div>

        <div
          style={{
            padding: '1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(12, 18, 18, 0.86)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--petrol-glow)', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
            <Smartphone size={15} /> Móvil vs PC
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 600, marginTop: '0.55rem' }}>
            {stats.mobilePct}% Móvil · {stats.desktopPct}% PC
          </div>
        </div>
      </div>

      {/* Paneles de barras: Páginas más visitadas, Clics y Redes Sociales */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '1.25rem',
        }}
      >
        {/* Top páginas */}
        <div
          style={{
            padding: '1.35rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(12, 18, 18, 0.86)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem', fontWeight: 500, marginBottom: '1rem' }}>
            <BarChart3 size={17} color="#2ea399" /> Páginas más visitadas
          </h3>
          {stats.topPages.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Aún no hay visitas registradas en este período.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {stats.topPages.map((item) => {
                const pct = Math.max(
                  6,
                  Math.round((item.count / (stats.topPages[0]?.count || 1)) * 100)
                );
                return (
                  <div key={item.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem', marginBottom: '0.25rem', gap: '0.5rem' }}>
                      <span style={{ color: 'var(--ink-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.label}
                      </span>
                      <strong style={{ color: '#9be8e0' }}>{item.count}</strong>
                    </div>
                    <div style={{ height: 6, borderRadius: 99, background: 'rgba(245,242,235,0.08)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: 'var(--petrol-glow)', borderRadius: 99 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top clics */}
        <div
          style={{
            padding: '1.35rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(12, 18, 18, 0.86)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem', fontWeight: 500, marginBottom: '1rem' }}>
            <MousePointerClick size={17} color="#2ea399" /> Dónde dieron más clic
          </h3>
          {stats.topClicks.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Aún no hay clics registrados en este período.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {stats.topClicks.map((item) => {
                const pct = Math.max(
                  6,
                  Math.round((item.count / (stats.topClicks[0]?.count || 1)) * 100)
                );
                return (
                  <div key={item.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem', marginBottom: '0.25rem', gap: '0.5rem' }}>
                      <span style={{ color: 'var(--ink-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.label}
                      </span>
                      <strong style={{ color: '#9be8e0' }}>{item.count}</strong>
                    </div>
                    <div style={{ height: 6, borderRadius: 99, background: 'rgba(245,242,235,0.08)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: '#38bdf8', borderRadius: 99 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Origen del tráfico */}
        <div
          style={{
            padding: '1.35rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(12, 18, 18, 0.86)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem', fontWeight: 500, marginBottom: '1rem' }}>
            <Globe size={17} color="#2ea399" /> Origen del tráfico (Redes)
          </h3>
          {stats.topReferrers.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Sin datos de origen todavía.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {stats.topReferrers.map((item) => {
                const pct = Math.max(
                  6,
                  Math.round((item.count / (stats.topReferrers[0]?.count || 1)) * 100)
                );
                return (
                  <div key={item.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem', marginBottom: '0.25rem', gap: '0.5rem' }}>
                      <span style={{ color: 'var(--ink-primary)' }}>{item.label}</span>
                      <strong style={{ color: '#9be8e0' }}>{item.count} sesiones</strong>
                    </div>
                    <div style={{ height: 6, borderRadius: 99, background: 'rgba(245,242,235,0.08)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: '#a78bfa', borderRadius: 99 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Ubicación geográfica (Ciudad / Región / País) */}
        <div
          style={{
            padding: '1.35rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(12, 18, 18, 0.86)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem', fontWeight: 500, marginBottom: '1rem' }}>
            <MapPin size={17} color="#2ea399" /> Ubicación geográfica (Ciudad / País)
          </h3>
          {stats.topLocations.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Sin ubicaciones registradas todavía en este período.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {stats.topLocations.map((item) => {
                const pct = Math.max(
                  6,
                  Math.round((item.count / (stats.topLocations[0]?.count || 1)) * 100)
                );
                return (
                  <div key={item.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem', marginBottom: '0.25rem', gap: '0.5rem' }}>
                      <span style={{ color: 'var(--ink-primary)' }}>{item.label}</span>
                      <strong style={{ color: '#9be8e0' }}>{item.count} sesiones</strong>
                    </div>
                    <div style={{ height: 6, borderRadius: 99, background: 'rgba(245,242,235,0.08)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: '#f59e0b', borderRadius: 99 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Flujo de actividad reciente */}
      <div
        style={{
          padding: '1.35rem',
          borderRadius: 'var(--radius-md)',
          background: 'rgba(12, 18, 18, 0.86)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <h3 style={{ fontSize: '1rem', fontWeight: 500, marginBottom: '1rem' }}>
          Actividad reciente de visitantes (últimos 30 movimientos)
        </h3>
        {filtered.length === 0 ? (
          <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
            Todavía no hay movimientos registrados. En cuanto alguien visite tu web o haga clic en
            alguna sección, aparecerá aquí en tiempo real.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '420px', overflowY: 'auto' }}>
            {filtered.slice(0, 30).map((ev) => (
              <div
                key={ev.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                  padding: '0.6rem 0.8rem',
                  borderRadius: '8px',
                  background: 'rgba(245, 242, 235, 0.03)',
                  border: '1px solid rgba(245, 242, 235, 0.07)',
                  fontSize: '0.82rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                  <span
                    className={`badge ${
                      ev.tipo === 'click' ? 'badge-pendiente' : 'badge-disponible'
                    }`}
                    style={{ fontSize: '0.66rem', padding: '0.18rem 0.55rem' }}
                  >
                    {ev.tipo === 'click' ? 'Clic' : 'Visita'}
                  </span>
                  <strong style={{ color: 'var(--ink-primary)' }}>
                    {ev.tipo === 'click' ? ev.elemento : formatRoute(ev.ruta)}
                  </strong>
                  {ev.tipo === 'click' && (
                    <span style={{ color: 'var(--ink-muted)' }}>en {formatRoute(ev.ruta)}</span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', color: 'var(--ink-muted)', fontSize: '0.76rem', flexWrap: 'wrap' }}>
                  {ev.ubicacion && ev.ubicacion !== 'Desconocida' && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.22rem', color: '#f4cf80' }}>
                      <MapPin size={12} /> {ev.ubicacion}
                    </span>
                  )}
                  <span>{ev.referrer || 'Directo'}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    {ev.dispositivo === 'mobile' ? <Smartphone size={13} /> : <Monitor size={13} />}
                    {ev.dispositivo === 'mobile' ? 'Móvil' : 'PC'}
                  </span>
                  <span>
                    {new Date(ev.created_at).toLocaleString('es-EC', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
