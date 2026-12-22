import React, { useCallback, useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import {
  CheckCircle2,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AnalyticsDashboard } from '../components/admin/AnalyticsDashboard';
import { ImageSourceField } from '../components/admin/ImageSourceField';
import { MediaguaGalleryAdmin } from '../components/admin/MediaguaGalleryAdmin';
import { ServiciosAdminPanel } from '../components/admin/ServiciosAdminPanel';
import { useSiteData } from '../context/SiteDataContext';
import { buildWhatsAppUrl, formatUsd, isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  CategoriaObra,
  ConfiguracionSitio,
  EventoAnalitica,
  InscripcionTaller,
  Obra,
  PedidoObra,
  PrintMedidaOption,
  PrintPapelOption,
  Proyecto,
  ProyectoDisciplina,
  TallerMediagua,
} from '../types/database';

const DEFAULT_PRINT_MEDIDAS: PrintMedidaOption[] = [
  { medida: '20 × 30 cm', disponible: true, precio: null },
  { medida: '30 × 40 cm', disponible: false, precio: null },
  { medida: '40 × 50 cm', disponible: false, precio: null },
];

type AdminTab =
  | 'obras'
  | 'pedidos'
  | 'servicios'
  | 'talleres'
  | 'inscripciones'
  | 'proyectos'
  | 'analiticas'
  | 'configuracion';

const EMPTY_OBRA: Omit<Obra, 'id'> = {
  titulo: '',
  categoria: 'pintura',
  anio: new Date().getFullYear(),
  tecnica: '',
  soporte: '',
  dimensiones: '',
  enmarcado: false,
  dimensiones_con_marco: '',
  precio_con_marco: null,
  print_medidas: [],
  print_papeles: [],
  serie: '',
  precio: 200,
  estado: 'disponible',
  es_seriada: false,
  stock: 1,
  imagen_principal: '',
  imagenes_detalle: [],
  mostrar_en_espiral: false,
  orden: 100,
};

const EMPTY_TALLER: Omit<TallerMediagua, 'id'> = {
  titulo: '',
  descripcion: '',
  horario: '',
  fechas: '',
  modalidad: 'Presencial — Mediagua Studio (Sur de Quito)',
  precio: 45,
  cupos_disponibles: 10,
  imagen: '',
  brochure_url: '',
  activo: true,
};

const EMPTY_PROYECTO: Omit<Proyecto, 'id'> = {
  slug: '',
  titulo: '',
  subtitulo: '',
  descripcion: '',
  anio: String(new Date().getFullYear()),
  imagenes: [],
  disciplinas: [],
  mostrar_en_espiral: false,
  orden: 10,
};

export const AdminPage: React.FC = () => {
  const {
    obras,
    proyectos,
    servicios,
    talleres,
    config,
    pedidosDemo,
    inscripcionesDemo,
    refreshAll,
    setObrasLocal,
    setProyectosLocal,
    setServiciosLocal,
    setTalleresLocal,
    setConfigLocal,
    setPedidosDemo,
  } = useSiteData();

  const [session, setSession] = useState<Session | null>(null);
  const [demoUnlocked, setDemoUnlocked] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('obras');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusIsError, setStatusIsError] = useState<boolean>(false);
  const [savingObra, setSavingObra] = useState<boolean>(false);

  // Pedidos, inscripciones y analíticas desde Supabase (o demo)
  const [pedidosLive, setPedidosLive] = useState<PedidoObra[]>([]);
  const [inscripcionesLive, setInscripcionesLive] = useState<InscripcionTaller[]>([]);
  const [eventosAnalitica, setEventosAnalitica] = useState<EventoAnalitica[]>([]);
  const [loadingAnalitica, setLoadingAnalitica] = useState<boolean>(false);
  const [analiticaError, setAnaliticaError] = useState<string | null>(null);

  // Formularios
  const [adminObraFilter, setAdminObraFilter] = useState<'todas' | CategoriaObra>('todas');
  const [editingObraId, setEditingObraId] = useState<string | null>(null);
  const [obraForm, setObraForm] = useState<Omit<Obra, 'id'>>(EMPTY_OBRA);
  const [obraDetallesText, setObraDetallesText] = useState('');

  const [editingTallerId, setEditingTallerId] = useState<string | null>(null);
  const [tallerForm, setTallerForm] = useState<Omit<TallerMediagua, 'id'>>(EMPTY_TALLER);

  const [editingProyectoId, setEditingProyectoId] = useState<string | null>(null);
  const [proyectoForm, setProyectoForm] = useState<Omit<Proyecto, 'id'>>(EMPTY_PROYECTO);
  const [proyectoImgsText, setProyectoImgsText] = useState('');
  const [proyectoNewImg, setProyectoNewImg] = useState('');
  const [proyectoDisciplinas, setProyectoDisciplinas] = useState<ProyectoDisciplina[]>([]);

  const [configForm, setConfigForm] = useState<ConfiguracionSitio>(config);
  const [audioTracksText, setAudioTracksText] = useState(config.pistas_audio.join('\n'));

  useEffect(() => {
    setConfigForm(config);
    setAudioTracksText(config.pistas_audio.join('\n'));
  }, [config]);

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => subscription.unsubscribe();
  }, []);

  const loadAdminRecords = useCallback(async () => {
    if (!supabase || !session) return;
    setLoadingAnalitica(true);
    setAnaliticaError(null);
    const [pedRes, inscRes, anaRes] = await Promise.all([
      supabase.from('pedidos_obras').select('*').order('fecha', { ascending: false }),
      supabase.from('inscripciones_talleres').select('*').order('fecha', { ascending: false }),
      supabase
        .from('eventos_analitica')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000),
    ]);
    if (!pedRes.error && pedRes.data) setPedidosLive(pedRes.data as PedidoObra[]);
    if (!inscRes.error && inscRes.data) {
      setInscripcionesLive(inscRes.data as InscripcionTaller[]);
    }
    if (anaRes.error) {
      setAnaliticaError(
        `Aún no se encuentra la tabla "eventos_analitica" en Supabase (${anaRes.error.message}). Ejecuta el bloque SQL de analíticas una sola vez en Supabase SQL Editor.`
      );
    } else if (anaRes.data) {
      setEventosAnalitica(anaRes.data as EventoAnalitica[]);
    }
    setLoadingAnalitica(false);
  }, [session]);

  useEffect(() => {
    if (session) {
      void loadAdminRecords();
    }
  }, [session, loadAdminRecords]);

  const pedidos = isSupabaseConfigured ? pedidosLive : pedidosDemo;
  const inscripciones = isSupabaseConfigured ? inscripcionesLive : inscripcionesDemo;

  const notify = (msg: string, isError: boolean = false) => {
    setStatusIsError(isError);
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), isError ? 9000 : 4500);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError(error.message);
    }
    setAuthLoading(false);
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setDemoUnlocked(false);
  };

  // --- CRUD OBRAS ---
  const handleSaveObra = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingObra(true);
    const detalles = obraDetallesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const { created_at: _createdAt, ...cleanForm } = obraForm;
    const cleanedPrintMedidas: PrintMedidaOption[] =
      cleanForm.categoria === 'prints'
        ? (cleanForm.print_medidas || [])
            .map((m) => ({
              medida: m.medida.trim(),
              disponible: Boolean(m.disponible),
              precio:
                m.precio === null || m.precio === undefined || Number.isNaN(Number(m.precio))
                  ? null
                  : Number(m.precio),
            }))
            .filter((m) => m.medida.length > 0)
        : [];

    const cleanedPrintPapeles: PrintPapelOption[] =
      cleanForm.categoria.toLowerCase() === 'prints'
        ? (cleanForm.print_papeles || [])
            .map((p) => ({
              nombre: p.nombre.trim(),
              imagen: p.imagen.trim(),
              medida: p.medida ? p.medida.trim() : '',
              precio:
                p.precio === null || p.precio === undefined || Number.isNaN(Number(p.precio))
                  ? null
                  : Number(p.precio),
              precio_extra:
                p.precio_extra === null ||
                p.precio_extra === undefined ||
                Number.isNaN(Number(p.precio_extra))
                  ? null
                  : Number(p.precio_extra),
            }))
            .filter((p) => p.nombre.length > 0)
        : [];

    const payload: Omit<Obra, 'id' | 'created_at'> = {
      ...cleanForm,
      anio: Number(cleanForm.anio) || new Date().getFullYear(),
      precio:
        cleanForm.precio === null || cleanForm.precio === undefined || Number.isNaN(Number(cleanForm.precio))
          ? null
          : Number(cleanForm.precio),
      precio_con_marco:
        cleanForm.precio_con_marco === null ||
        cleanForm.precio_con_marco === undefined ||
        Number.isNaN(Number(cleanForm.precio_con_marco))
          ? null
          : Number(cleanForm.precio_con_marco),
      print_medidas: cleanedPrintMedidas,
      print_papeles: cleanedPrintPapeles,
      imagenes_detalle: detalles,
      stock: cleanForm.es_seriada
        ? Math.max(0, Number(cleanForm.stock))
        : cleanForm.estado === 'vendido'
        ? 0
        : 1,
    };

    try {
      if (supabase) {
        const isUuid =
          editingObraId !== null &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(editingObraId);

        if (editingObraId && !isUuid) {
          notify(
            'Esta obra proviene del respaldo local (no de Supabase). Pulsa "Recargar" arriba para traer las obras reales de Supabase.',
            true
          );
          return;
        }

        const res = editingObraId
          ? await supabase
              .from('obras')
              .update(payload)
              .eq('id', editingObraId)
              .select('id')
          : await supabase.from('obras').insert(payload).select('id');

        if (res.error) {
          notify(`Error de Supabase al guardar obra: ${res.error.message}`, true);
          return;
        }
        if (!res.data || res.data.length === 0) {
          notify(
            'Supabase no actualizó ninguna fila. Cierra sesión y vuelve a entrar en /admin, o verifica las políticas RLS de "obras".',
            true
          );
          return;
        }
        await refreshAll();
      } else {
        if (editingObraId) {
          setObrasLocal((prev) =>
            prev.map((o) => (o.id === editingObraId ? { ...payload, id: editingObraId } : o))
          );
        } else {
          setObrasLocal((prev) => [{ ...payload, id: `obra-${Date.now()}` }, ...prev]);
        }
      }

      setEditingObraId(null);
      setObraForm(EMPTY_OBRA);
      setObraDetallesText('');
      notify('¡Obra actualizada y guardada en Supabase correctamente!');
    } finally {
      setSavingObra(false);
    }
  };

  const handleDeleteObra = async (id: string) => {
    if (!window.confirm('¿Eliminar esta obra del catálogo?')) return;
    if (supabase) {
      const { error } = await supabase.from('obras').delete().eq('id', id);
      if (error) return notify(`Error: ${error.message}`);
      await refreshAll();
    } else {
      setObrasLocal((prev) => prev.filter((o) => o.id !== id));
    }
    notify('Obra eliminada.');
  };

  const handleQuickToggleEstado = async (obra: Obra) => {
    const nextEstado = obra.estado === 'disponible' ? 'vendido' : 'disponible';
    const nextStock = nextEstado === 'vendido' ? 0 : Math.max(1, obra.stock);
    if (supabase) {
      const { error } = await supabase
        .from('obras')
        .update({ estado: nextEstado, stock: nextStock })
        .eq('id', obra.id);
      if (error) return notify(`Error: ${error.message}`);
      await refreshAll();
    } else {
      setObrasLocal((prev) =>
        prev.map((o) =>
          o.id === obra.id ? { ...o, estado: nextEstado, stock: nextStock } : o
        )
      );
    }
    notify(`Obra "${obra.titulo}" marcada como ${nextEstado}.`);
  };

  // --- CONFIRMAR VENTA (A4) ---
  const handleConfirmarVenta = async (pedido: PedidoObra) => {
    if (
      !window.confirm(
        `¿Confirmar venta de "${pedido.obra_titulo}" (Cantidad: ${pedido.cantidad})? Esto descontará el stock automáticamente.`
      )
    ) {
      return;
    }

    if (supabase) {
      const { error } = await supabase.rpc('confirmar_venta_obra', {
        p_pedido_id: pedido.id,
      });
      if (error) {
        notify(`Error al confirmar venta: ${error.message}`);
        return;
      }
      await Promise.all([refreshAll(), loadAdminRecords()]);
    } else {
      setPedidosDemo((prev) =>
        prev.map((p) =>
          p.id === pedido.id ? { ...p, estado_pedido: 'confirmado' } : p
        )
      );
      if (pedido.obra_id) {
        setObrasLocal((prev) =>
          prev.map((o) => {
            if (o.id !== pedido.obra_id) return o;
            const nuevoStock = Math.max(0, o.stock - pedido.cantidad);
            return {
              ...o,
              stock: nuevoStock,
              estado: !o.es_seriada || nuevoStock <= 0 ? 'vendido' : o.estado,
            };
          })
        );
      }
    }
    notify('Venta confirmada y stock actualizado correctamente.');
  };

  const handleEliminarPedido = async (pedido: PedidoObra) => {
    if (!window.confirm(`¿Eliminar el pedido de "${pedido.obra_titulo}" (${pedido.nombre_cliente})?`)) {
      return;
    }
    if (supabase) {
      const { error } = await supabase.from('pedidos_obras').delete().eq('id', pedido.id);
      if (error) {
        return notify(`Error al eliminar pedido: ${error.message}`, true);
      }
      setPedidosLive((prev) => prev.filter((item) => item.id !== pedido.id));
    } else {
      setPedidosDemo((prev) => prev.filter((item) => item.id !== pedido.id));
    }
    notify('Pedido eliminado correctamente.');
  };

  // --- CRUD TALLERES ---
  const handleSaveTaller = async (e: React.FormEvent) => {
    e.preventDefault();
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const isUuid = editingTallerId !== null && uuidRegex.test(editingTallerId);

    if (supabase) {
      if (editingTallerId && isUuid) {
        const { error } = await supabase
          .from('talleres_mediagua')
          .update(tallerForm)
          .eq('id', editingTallerId);
        if (error) return notify(`Error: ${error.message}`, true);
      } else if (editingTallerId && !isUuid) {
        // El taller venía del respaldo inicial local (ej. "taller-vacacional").
        // Si la tabla en Supabase aún está vacía, migramos todos los talleres con este cambio ya aplicado
        // para que no se pierdan los demás talleres al pasar a modo base de datos real.
        const { count } = await supabase
          .from('talleres_mediagua')
          .select('id', { count: 'exact', head: true });
        if (!count || count === 0) {
          const rowsToSeed = talleres.map((t) => {
            if (t.id === editingTallerId) {
              return { ...tallerForm };
            }
            const { id: _oldId, ...rest } = t;
            return rest;
          });
          const { error } = await supabase.from('talleres_mediagua').insert(rowsToSeed);
          if (error) return notify(`Error: ${error.message}`, true);
        } else {
          const { error } = await supabase.from('talleres_mediagua').insert(tallerForm);
          if (error) return notify(`Error: ${error.message}`, true);
        }
      } else {
        const { error } = await supabase.from('talleres_mediagua').insert(tallerForm);
        if (error) return notify(`Error: ${error.message}`, true);
      }
      await refreshAll();
    } else {
      if (editingTallerId) {
        setTalleresLocal((prev) =>
          prev.map((t) =>
            t.id === editingTallerId ? { ...tallerForm, id: editingTallerId } : t
          )
        );
      } else {
        setTalleresLocal((prev) => [{ ...tallerForm, id: `taller-${Date.now()}` }, ...prev]);
      }
    }
    setEditingTallerId(null);
    setTallerForm(EMPTY_TALLER);
    notify('Taller guardado correctamente.');
  };

  // --- CRUD PROYECTOS ---
  const handleSaveProyecto = async (e: React.FormEvent) => {
    e.preventDefault();
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const isUuid = editingProyectoId !== null && uuidRegex.test(editingProyectoId);
    const imgs = proyectoImgsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanedDisciplinas = proyectoDisciplinas
      .filter((d) => d.nombre.trim())
      .map((d) => ({
        slug:
          d.slug.trim() ||
          d.nombre
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-'),
        nombre: d.nombre.trim(),
        descripcion: d.descripcion.trim(),
        imagenes: d.imagenes.map((u) => u.trim()).filter(Boolean),
      }));
    const payload: Omit<Proyecto, 'id'> = {
      ...proyectoForm,
      imagenes: imgs,
      disciplinas: cleanedDisciplinas,
    };

    if (supabase) {
      if (editingProyectoId && isUuid) {
        const { error } = await supabase
          .from('proyectos')
          .update(payload)
          .eq('id', editingProyectoId);
        if (error) return notify(`Error: ${error.message}`, true);
      } else if (editingProyectoId && !isUuid) {
        const { count } = await supabase
          .from('proyectos')
          .select('id', { count: 'exact', head: true });
        if (!count || count === 0) {
          const rowsToSeed = proyectos.map((p) => {
            if (p.id === editingProyectoId) {
              return { ...payload };
            }
            const { id: _oldId, ...rest } = p;
            return rest;
          });
          const { error } = await supabase.from('proyectos').insert(rowsToSeed);
          if (error) return notify(`Error: ${error.message}`, true);
        } else {
          const { error } = await supabase.from('proyectos').insert(payload);
          if (error) return notify(`Error: ${error.message}`, true);
        }
      } else {
        const { error } = await supabase.from('proyectos').insert(payload);
        if (error) return notify(`Error: ${error.message}`, true);
      }
      await refreshAll();
    } else {
      if (editingProyectoId) {
        setProyectosLocal((prev) =>
          prev.map((p) =>
            p.id === editingProyectoId ? { ...payload, id: editingProyectoId } : p
          )
        );
      } else {
        setProyectosLocal((prev) => [{ ...payload, id: `proj-${Date.now()}` }, ...prev]);
      }
    }
    setEditingProyectoId(null);
    setProyectoForm(EMPTY_PROYECTO);
    setProyectoImgsText('');
    setProyectoDisciplinas([]);
    notify('Proyecto guardado correctamente.');
  };

  // --- GUARDAR CONFIGURACIÓN ---
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const pistas = audioTracksText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const payload: ConfiguracionSitio = { ...configForm, pistas_audio: pistas };

    if (supabase) {
      const { error } = await supabase
        .from('configuracion_sitio')
        .upsert(payload, { onConflict: 'id' });
      if (error) return notify(`Error: ${error.message}`);
      await refreshAll();
    } else {
      setConfigLocal(payload);
    }
    notify('Configuración del sitio actualizada.');
  };

  // Pantalla de acceso protegido
  const isAuthenticated = isSupabaseConfigured ? Boolean(session) : demoUnlocked;

  if (!isAuthenticated) {
    return (
      <main className="page-shell">
        <div className="container" style={{ maxWidth: 460 }}>
          <div className="modal-card" style={{ margin: '2rem auto' }}>
            <span className="eyebrow">
              <ShieldCheck size={14} /> Panel de Administración
            </span>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 400, marginTop: '0.4rem' }}>
              Acceso MarPled / Admin
            </h1>

            {isSupabaseConfigured ? (
              <form onSubmit={handleLogin} style={{ marginTop: '1.5rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="admin-email">
                    Correo administrador
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    className="form-input"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="mpilaguano99@gmail.com"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="admin-pass">
                    Contraseña
                  </label>
                  <input
                    id="admin-pass"
                    type="password"
                    className="form-input"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                {authError && (
                  <p style={{ color: '#f87171', fontSize: '0.85rem', marginBottom: '1rem' }}>
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  disabled={authLoading}
                >
                  {authLoading ? 'Ingresando...' : 'Iniciar sesión con Supabase'}
                </button>
              </form>
            ) : (
              <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
                  Aún no se detectaron variables <code>VITE_SUPABASE_URL</code> y{' '}
                  <code>VITE_SUPABASE_ANON_KEY</code> en tu archivo <code>.env</code>. Puedes
                  explorar el panel completo en modo demo local o conectar tu proyecto de Supabase
                  siguiendo el archivo <code>README.md</code>.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setDemoUnlocked(true)}
                >
                  Entrar en modo vista previa local
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <div className="container">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            marginBottom: '2rem',
          }}
        >
          <div>
            <span className="eyebrow">
              {isSupabaseConfigured ? 'Conectado a Supabase' : 'Modo Demo Local'}
            </span>
            <h1 className="section-title" style={{ fontSize: 'clamp(1.7rem, 3vw, 2.4rem)', marginTop: '0.3rem' }}>
              Panel de Gestión — MarPled &amp; Mediagua
            </h1>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                void refreshAll();
                void loadAdminRecords();
              }}
            >
              <RefreshCw size={15} /> Recargar
            </button>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              <LogOut size={15} /> Salir
            </button>
          </div>
        </div>

        {statusMsg && (
          <div
            role="status"
            style={{
              position: 'fixed',
              right: '1.5rem',
              bottom: '1.5rem',
              zIndex: 250,
              maxWidth: '420px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.95rem 1.25rem',
              borderRadius: 'var(--radius-md)',
              background: statusIsError ? 'rgba(127, 29, 29, 0.94)' : 'rgba(15, 61, 62, 0.95)',
              border: statusIsError
                ? '1px solid rgba(248, 113, 113, 0.6)'
                : '1px solid var(--petrol-glow)',
              boxShadow: '0 18px 50px rgba(0, 0, 0, 0.7)',
              fontSize: '0.9rem',
              color: '#f5f2eb',
            }}
          >
            <CheckCircle2 size={18} color={statusIsError ? '#fca5a5' : '#2ea399'} style={{ flexShrink: 0 }} />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Pestañas */}
        <nav className="filter-bar" aria-label="Secciones de administración">
          {(
            [
              ['obras', `Obras (${obras.length})`],
              ['servicios', `Servicios (${servicios.length})`],
              ['pedidos', `Pedidos (${pedidos.length})`],
              ['talleres', `Talleres (${talleres.length})`],
              ['inscripciones', `Inscripciones (${inscripciones.length})`],
              ['proyectos', `Proyectos (${proyectos.length})`],
              ['analiticas', `Tráfico y Clics (${eventosAnalitica.length})`],
              ['configuracion', 'Configuración & Audio'],
            ] as [AdminTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`filter-pill ${activeTab === key ? 'active' : ''}`}
              onClick={() => setActiveTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* TAB 1: OBRAS */}
        {activeTab === 'obras' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.3fr)', gap: '2rem' }} className="admin-grid">
            <form
              onSubmit={handleSaveObra}
              style={{
                padding: '1.5rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(12, 18, 18, 0.88)',
                border: '1px solid var(--border-petrol)',
              }}
            >
              <h2 style={{ fontSize: '1.2rem', fontWeight: 500, marginBottom: '1rem' }}>
                {editingObraId ? 'Editar Obra' : 'Nueva Obra'}
              </h2>

              <div className="form-group">
                <label className="form-label">Título *</label>
                <input
                  className="form-input"
                  required
                  value={obraForm.titulo}
                  onChange={(e) => setObraForm({ ...obraForm, titulo: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Categoría</label>
                  <select
                    className="form-select"
                    value={obraForm.categoria}
                    onChange={(e) => {
                      const nextCat = e.target.value as CategoriaObra;
                      const currentMedidas = obraForm.print_medidas || [];
                      setObraForm({
                        ...obraForm,
                        categoria: nextCat,
                        es_seriada:
                          !editingObraId && (nextCat === 'grabado' || nextCat === 'prints')
                            ? true
                            : obraForm.es_seriada,
                        print_medidas:
                          nextCat === 'prints' && currentMedidas.length === 0
                            ? DEFAULT_PRINT_MEDIDAS.map((m) => ({ ...m }))
                            : currentMedidas,
                      });
                    }}
                  >
                    <option value="pintura">Pintura</option>
                    <option value="dibujo">Dibujo</option>
                    <option value="grabado">Grabado</option>
                    <option value="prints">Prints</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Año</label>
                  <input
                    type="number"
                    className="form-input"
                    value={obraForm.anio}
                    onChange={(e) => setObraForm({ ...obraForm, anio: Number(e.target.value) })}
                  />
                </div>
              </div>

              {/* Configuración destacada para PRINTS: múltiples medidas + calidades de papel / ediciones especiales */}
              {obraForm.categoria.toLowerCase() === 'prints' && (
                <div
                  style={{
                    marginBottom: '1.15rem',
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(15, 61, 62, 0.28)',
                    border: '1px solid var(--petrol-glow)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem',
                        marginBottom: '0.55rem',
                      }}
                    >
                      <span className="eyebrow" style={{ fontSize: '0.72rem' }}>
                        Medidas y Precios del Print
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.25rem 0.65rem', fontSize: '0.74rem' }}
                        onClick={() =>
                          setObraForm({
                            ...obraForm,
                            print_medidas: [
                              ...(obraForm.print_medidas && obraForm.print_medidas.length > 0
                                ? obraForm.print_medidas
                                : DEFAULT_PRINT_MEDIDAS),
                              { medida: '', disponible: true, precio: null },
                            ],
                          })
                        }
                      >
                        <Plus size={13} /> Agregar medida
                      </button>
                    </div>
                    <p style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', marginBottom: '0.65rem' }}>
                      Marca la casilla de las medidas disponibles y coloca el precio (USD) de cada
                      medida. Solo las medidas marcadas se mostrarán al público.
                    </p>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '24px 1fr 105px 28px',
                        gap: '0.45rem',
                        fontSize: '0.7rem',
                        color: 'var(--ink-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <span>Ver</span>
                      <span>Medida</span>
                      <span>Precio (USD)</span>
                      <span />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {(obraForm.print_medidas && obraForm.print_medidas.length > 0
                        ? obraForm.print_medidas
                        : DEFAULT_PRINT_MEDIDAS
                      ).map((item, idx, list) => (
                        <div
                          key={idx}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '24px 1fr 105px 28px',
                            gap: '0.45rem',
                            alignItems: 'center',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(item.disponible)}
                            title="Mostrar esta medida al público"
                            style={{ accentColor: '#2ea399', width: 16, height: 16, cursor: 'pointer' }}
                            onChange={(e) => {
                              const next = list.map((m, i) =>
                                i === idx ? { ...m, disponible: e.target.checked } : { ...m }
                              );
                              setObraForm({ ...obraForm, print_medidas: next });
                            }}
                          />
                          <input
                            className="form-input"
                            style={{ padding: '0.45rem 0.65rem', fontSize: '0.84rem' }}
                            value={item.medida}
                            placeholder={`Ej. ${idx === 0 ? '20 × 30 cm' : idx === 1 ? '30 × 40 cm' : '40 × 50 cm'}`}
                            onChange={(e) => {
                              const next = list.map((m, i) =>
                                i === idx ? { ...m, medida: e.target.value } : { ...m }
                              );
                              setObraForm({ ...obraForm, print_medidas: next });
                            }}
                          />
                          <input
                            type="number"
                            className="form-input"
                            style={{ padding: '0.45rem 0.55rem', fontSize: '0.84rem' }}
                            value={item.precio ?? ''}
                            placeholder="USD"
                            title="Precio opcional para esta medida"
                            onChange={(e) => {
                              const val = e.target.value === '' ? null : Number(e.target.value);
                              const next = list.map((m, i) =>
                                i === idx ? { ...m, precio: val } : { ...m }
                              );
                              setObraForm({ ...obraForm, print_medidas: next });
                            }}
                          />
                          <button
                            type="button"
                            className="btn-ghost"
                            aria-label="Eliminar medida"
                            onClick={() => {
                              const next = list.filter((_, i) => i !== idx);
                              setObraForm({ ...obraForm, print_medidas: next });
                            }}
                          >
                            <Trash2 size={14} color="#f87171" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Calidades de Papel / Ediciones Especiales con medida, precio e imagen propia */}
                  <div style={{ borderTop: '1px solid rgba(245, 242, 235, 0.14)', paddingTop: '0.9rem' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem',
                        marginBottom: '0.55rem',
                      }}
                    >
                      <span className="eyebrow" style={{ fontSize: '0.72rem' }}>
                        Papeles / Ediciones Especiales
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.25rem 0.65rem', fontSize: '0.74rem' }}
                        onClick={() =>
                          setObraForm({
                            ...obraForm,
                            print_papeles: [
                              ...(obraForm.print_papeles || []),
                              { nombre: '', imagen: '', medida: '', precio: null, precio_extra: null },
                            ],
                          })
                        }
                      >
                        <Plus size={13} /> Agregar edición / papel
                      </button>
                    </div>
                    <p style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', marginBottom: '0.7rem' }}>
                      Agrega otros tipos de papel o ediciones especiales de esta misma ilustración con
                      su propia medida, precio y fotografía. Al elegirla en la web, la imagen y el
                      precio cambiarán automáticamente.
                    </p>

                    {(obraForm.print_papeles || []).length === 0 ? (
                      <div
                        style={{
                          fontSize: '0.78rem',
                          color: 'var(--ink-muted)',
                          padding: '0.6rem 0.75rem',
                          borderRadius: 'var(--radius-sm)',
                          background: 'rgba(6, 10, 10, 0.45)',
                        }}
                      >
                        Sin ediciones especiales ni papeles extra todavía. Pulsa «Agregar edición /
                        papel» para añadir uno.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {(obraForm.print_papeles || []).map((papel, pIdx) => (
                          <div
                            key={pIdx}
                            style={{
                              padding: '0.8rem',
                              borderRadius: 'var(--radius-sm)',
                              background: 'rgba(6, 10, 10, 0.72)',
                              border: '1px solid rgba(245, 242, 235, 0.14)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '0.55rem',
                            }}
                          >
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr auto',
                                gap: '0.5rem',
                                alignItems: 'center',
                              }}
                            >
                              <input
                                className="form-input"
                                style={{ padding: '0.45rem 0.65rem', fontSize: '0.84rem' }}
                                value={papel.nombre}
                                placeholder="Nombre del papel o edición (ej. Papel Algodón 310g / Edición Especial)"
                                onChange={(e) => {
                                  const next = (obraForm.print_papeles || []).map((p, i) =>
                                    i === pIdx ? { ...p, nombre: e.target.value } : p
                                  );
                                  setObraForm({ ...obraForm, print_papeles: next });
                                }}
                              />
                              <button
                                type="button"
                                className="btn-ghost"
                                aria-label="Eliminar edición o papel"
                                onClick={() => {
                                  const next = (obraForm.print_papeles || []).filter(
                                    (_, i) => i !== pIdx
                                  );
                                  setObraForm({ ...obraForm, print_papeles: next });
                                }}
                              >
                                <Trash2 size={14} color="#f87171" />
                              </button>
                            </div>

                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 120px',
                                gap: '0.5rem',
                              }}
                            >
                              <input
                                className="form-input"
                                style={{ padding: '0.45rem 0.65rem', fontSize: '0.84rem' }}
                                value={papel.medida ?? ''}
                                placeholder="Medida propia (opcional, ej. 35 × 50 cm)"
                                onChange={(e) => {
                                  const next = (obraForm.print_papeles || []).map((p, i) =>
                                    i === pIdx ? { ...p, medida: e.target.value } : p
                                  );
                                  setObraForm({ ...obraForm, print_papeles: next });
                                }}
                              />
                              <input
                                type="number"
                                className="form-input"
                                style={{ padding: '0.45rem 0.55rem', fontSize: '0.84rem' }}
                                value={papel.precio ?? ''}
                                placeholder="Precio USD"
                                title="Precio propio en USD para esta edición/papel (opcional)"
                                onChange={(e) => {
                                  const val = e.target.value === '' ? null : Number(e.target.value);
                                  const next = (obraForm.print_papeles || []).map((p, i) =>
                                    i === pIdx ? { ...p, precio: val } : p
                                  );
                                  setObraForm({ ...obraForm, print_papeles: next });
                                }}
                              />
                            </div>

                            <ImageSourceField
                              label={`Imagen para ${papel.nombre || `edición / papel #${pIdx + 1}`}`}
                              value={papel.imagen}
                              onChange={(url) => {
                                const next = (obraForm.print_papeles || []).map((p, i) =>
                                  i === pIdx ? { ...p, imagen: url } : p
                                );
                                setObraForm({ ...obraForm, print_papeles: next });
                              }}
                              folder="obras"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Técnica</label>
                  <input
                    className="form-input"
                    value={obraForm.tecnica}
                    onChange={(e) => setObraForm({ ...obraForm, tecnica: e.target.value })}
                    placeholder="Óleo, xilografía..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Soporte</label>
                  <input
                    className="form-input"
                    value={obraForm.soporte}
                    onChange={(e) => setObraForm({ ...obraForm, soporte: e.target.value })}
                    placeholder="Lienzo, papel algodón..."
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Medidas sin marco</label>
                  <input
                    className="form-input"
                    value={obraForm.dimensiones}
                    onChange={(e) => setObraForm({ ...obraForm, dimensiones: e.target.value })}
                    placeholder="Ej. 50 × 70 cm"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Medidas con marco</label>
                  <input
                    className="form-input"
                    value={obraForm.dimensiones_con_marco ?? ''}
                    onChange={(e) =>
                      setObraForm({ ...obraForm, dimensiones_con_marco: e.target.value })
                    }
                    placeholder="Ej. 62 × 82 cm (opcional)"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Precio (USD)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={obraForm.precio ?? ''}
                    onChange={(e) =>
                      setObraForm({
                        ...obraForm,
                        precio: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    placeholder="Vacío = Consultar"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Precio con marco (opcional)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={obraForm.precio_con_marco ?? ''}
                    onChange={(e) =>
                      setObraForm({
                        ...obraForm,
                        precio_con_marco: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    placeholder="Solo si ofrece marco extra"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Estado</label>
                  <select
                    className="form-select"
                    value={obraForm.estado}
                    onChange={(e) =>
                      setObraForm({
                        ...obraForm,
                        estado: e.target.value as 'disponible' | 'vendido',
                      })
                    }
                  >
                    <option value="disponible">Disponible</option>
                    <option value="vendido">Vendido</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Stock</label>
                  <input
                    type="number"
                    min={0}
                    className="form-input"
                    value={obraForm.stock}
                    onChange={(e) => setObraForm({ ...obraForm, stock: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.15rem', marginBottom: '1rem', fontSize: '0.86rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(obraForm.enmarcado)}
                    onChange={(e) => setObraForm({ ...obraForm, enmarcado: e.target.checked })}
                  />
                  Enmarcado
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={obraForm.es_seriada}
                    onChange={(e) => setObraForm({ ...obraForm, es_seriada: e.target.checked })}
                  />
                  Edición seriada
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={obraForm.mostrar_en_espiral}
                    onChange={(e) =>
                      setObraForm({ ...obraForm, mostrar_en_espiral: e.target.checked })
                    }
                  />
                  Mostrar en Espiral 3D
                </label>
              </div>

              <ImageSourceField
                label="Imagen Principal *"
                value={obraForm.imagen_principal}
                onChange={(url) => setObraForm({ ...obraForm, imagen_principal: url })}
                folder="obras"
              />

              <div className="form-group">
                <label className="form-label">Imágenes de detalle (una ruta/URL por línea)</label>
                <textarea
                  rows={2}
                  className="form-textarea"
                  value={obraDetallesText}
                  onChange={(e) => setObraDetallesText(e.target.value)}
                  placeholder="/assets/obras-disponibles/..."
                />
              </div>

              <div style={{ display: 'flex', gap: '0.65rem' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={savingObra}
                >
                  <Save size={16} />{' '}
                  {savingObra
                    ? 'Guardando...'
                    : editingObraId
                    ? 'Actualizar Obra'
                    : 'Crear Obra'}
                </button>
                {editingObraId && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      setEditingObraId(null);
                      setObraForm(EMPTY_OBRA);
                      setObraDetallesText('');
                    }}
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>

            {/* Listado de obras organizado en subsecciones (Dibujos, Pinturas, Grabados y Prints) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {(
                  [
                    { key: 'todas', label: 'Todas' },
                    { key: 'dibujo', label: 'Dibujos' },
                    { key: 'pintura', label: 'Pinturas' },
                    { key: 'grabado', label: 'Grabados' },
                    { key: 'prints', label: 'Prints' },
                  ] as const
                ).map((sub) => {
                  const count =
                    sub.key === 'todas'
                      ? obras.length
                      : obras.filter((o) => o.categoria === sub.key).length;
                  return (
                    <button
                      key={sub.key}
                      type="button"
                      className={`filter-pill ${adminObraFilter === sub.key ? 'active' : ''}`}
                      style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                      onClick={() => setAdminObraFilter(sub.key)}
                    >
                      {sub.label} ({count})
                    </button>
                  );
                })}
              </div>

              {(
                [
                  { key: 'dibujo', label: 'Dibujos' },
                  { key: 'pintura', label: 'Pinturas' },
                  { key: 'grabado', label: 'Grabados' },
                  { key: 'prints', label: 'Prints' },
                ] as const
              )
                .filter((sec) => adminObraFilter === 'todas' || adminObraFilter === sec.key)
                .map((sec) => {
                  const items = obras.filter((o) => o.categoria === sec.key);
                  return (
                    <div
                      key={sec.key}
                      style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.45rem 0.25rem',
                          borderBottom: '1px solid var(--border-petrol)',
                        }}
                      >
                        <span className="eyebrow" style={{ fontSize: '0.72rem' }}>
                          {sec.label}
                        </span>
                        <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                          {items.length} {items.length === 1 ? 'obra' : 'obras'}
                        </span>
                      </div>

                      {items.length === 0 ? (
                        <p style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', padding: '0.4rem 0.25rem' }}>
                          No hay obras en {sec.label.toLowerCase()} todavía.
                        </p>
                      ) : (
                        items.map((o) => (
                          <div
                            key={o.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '1rem',
                              padding: '0.85rem 1rem',
                              borderRadius: 'var(--radius-md)',
                              background:
                                editingObraId === o.id
                                  ? 'rgba(15, 61, 62, 0.35)'
                                  : 'rgba(12, 18, 18, 0.8)',
                              border:
                                editingObraId === o.id
                                  ? '1px solid var(--petrol-glow)'
                                  : '1px solid var(--border-subtle)',
                            }}
                          >
                            <img
                              src={o.imagen_principal}
                              alt={o.titulo}
                              style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 6 }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div
                                style={{
                                  fontWeight: 500,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {o.titulo}
                              </div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                                {formatUsd(o.precio)} · Stock: {o.stock}
                                {o.enmarcado ? ' · Enmarcado' : ''}
                                {o.mostrar_en_espiral ? ' · ★ Espiral' : ''}
                              </div>
                            </div>
                            <button
                              type="button"
                              className={`badge ${
                                o.estado === 'disponible' ? 'badge-disponible' : 'badge-vendido'
                              }`}
                              onClick={() => handleQuickToggleEstado(o)}
                              title="Clic para alternar Disponible / Vendido"
                            >
                              {o.estado}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                              onClick={() => {
                                setEditingObraId(o.id);
                                const { id: _id, created_at: _ca, ...rest } = o;
                                const initialMedidas =
                                  o.categoria === 'prints' &&
                                  (!o.print_medidas || o.print_medidas.length === 0)
                                    ? DEFAULT_PRINT_MEDIDAS.map((m) => ({ ...m }))
                                    : o.print_medidas || [];
                                setObraForm({
                                  ...rest,
                                  print_medidas: initialMedidas,
                                  print_papeles: o.print_papeles || [],
                                });
                                setObraDetallesText((o.imagenes_detalle || []).join('\n'));
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn-ghost"
                              onClick={() => handleDeleteObra(o.id)}
                              aria-label="Eliminar obra"
                            >
                              <Trash2 size={16} color="#f87171" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* TAB 2: PEDIDOS_OBRAS CON BOTÓN CONFIRMAR VENTA */}
        {activeTab === 'pedidos' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {pedidos.length === 0 ? (
              <p style={{ color: 'var(--ink-secondary)' }}>
                Aún no hay pedidos registrados. Cuando un visitante envíe el formulario de compra en
                el catálogo, aparecerá aquí como "pendiente".
              </p>
            ) : (
              pedidos.map((p) => (
                <div
                  key={p.id}
                  style={{
                    padding: '1.2rem 1.4rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(12, 18, 18, 0.85)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <span
                        className={`badge ${
                          p.estado_pedido === 'confirmado'
                            ? 'badge-disponible'
                            : p.estado_pedido === 'pendiente'
                            ? 'badge-pendiente'
                            : 'badge-vendido'
                        }`}
                      >
                        {p.estado_pedido}
                      </span>
                      <strong>{p.obra_titulo}</strong>
                      <span style={{ fontSize: '0.84rem', color: '#9be8e0' }}>
                        × {p.cantidad}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', marginTop: '0.4rem' }}>
                      Cliente: <strong>{p.nombre_cliente}</strong> · {p.contacto_cliente} · {p.ciudad}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: '0.2rem' }}>
                      {new Date(p.fecha).toLocaleString('es-EC')}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center' }}>
                    {p.estado_pedido === 'pendiente' && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleConfirmarVenta(p)}
                      >
                        <CheckCircle2 size={16} /> Confirmar venta
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{
                        borderColor: 'rgba(232, 118, 118, 0.45)',
                        color: '#f09595',
                      }}
                      onClick={() => handleEliminarPedido(p)}
                    >
                      <Trash2 size={16} /> Eliminar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: TALLERES */}
        {activeTab === 'talleres' && (
          <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.2fr)', gap: '2rem' }} className="admin-grid">
            <form
              onSubmit={handleSaveTaller}
              style={{
                padding: '1.5rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(12, 18, 18, 0.88)',
                border: '1px solid var(--border-petrol)',
              }}
            >
              <h2 style={{ fontSize: '1.2rem', fontWeight: 500, marginBottom: '1rem' }}>
                {editingTallerId ? 'Editar Taller' : 'Nuevo Taller — Mediagua Studio'}
              </h2>
              <div className="form-group">
                <label className="form-label">Título *</label>
                <input
                  className="form-input"
                  required
                  value={tallerForm.titulo}
                  onChange={(e) => setTallerForm({ ...tallerForm, titulo: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Descripción</label>
                <textarea
                  rows={3}
                  className="form-textarea"
                  value={tallerForm.descripcion}
                  onChange={(e) => setTallerForm({ ...tallerForm, descripcion: e.target.value })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Horario</label>
                  <input
                    className="form-input"
                    value={tallerForm.horario}
                    onChange={(e) => setTallerForm({ ...tallerForm, horario: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Fechas</label>
                  <input
                    className="form-input"
                    value={tallerForm.fechas}
                    onChange={(e) => setTallerForm({ ...tallerForm, fechas: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Precio (USD)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={tallerForm.precio ?? ''}
                    onChange={(e) =>
                      setTallerForm({
                        ...tallerForm,
                        precio: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Cupos disponibles</label>
                  <input
                    type="number"
                    className="form-input"
                    value={tallerForm.cupos_disponibles}
                    onChange={(e) =>
                      setTallerForm({ ...tallerForm, cupos_disponibles: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <ImageSourceField
                label="Imagen del Taller"
                value={tallerForm.imagen}
                onChange={(url) => setTallerForm({ ...tallerForm, imagen: url })}
                folder="talleres"
              />

              <div className="form-group" style={{ marginBottom: '1.1rem' }}>
                <label className="form-label">Estado de vigencia del taller</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginTop: '0.35rem' }}>
                  <button
                    type="button"
                    className={`filter-pill ${tallerForm.activo ? 'active' : ''}`}
                    style={{ textAlign: 'center', justifyContent: 'center' }}
                    onClick={() => setTallerForm({ ...tallerForm, activo: true })}
                  >
                    Vigente · Abierto
                  </button>
                  <button
                    type="button"
                    className={`filter-pill ${!tallerForm.activo ? 'active' : ''}`}
                    style={{ textAlign: 'center', justifyContent: 'center' }}
                    onClick={() => setTallerForm({ ...tallerForm, activo: false })}
                  >
                    No vigente (Temporada)
                  </button>
                </div>
                <p style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: '0.4rem' }}>
                  {tallerForm.activo
                    ? 'Se muestra abierto con botón "Inscribirme" en Mediagua Studio.'
                    : 'Sigue visible en Mediagua Studio pero con la burbuja "No vigente · Próxima temporada".'}
                </p>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                <Save size={16} /> Guardar Taller
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {talleres.map((t) => (
                <div
                  key={t.id}
                  style={{
                    padding: '1rem 1.2rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(12, 18, 18, 0.85)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 500 }}>{t.titulo}</span>
                      <span
                        className="badge"
                        style={
                          t.activo
                            ? {
                                background: 'rgba(46, 163, 153, 0.16)',
                                color: '#9be8e0',
                                border: '1px solid rgba(46, 163, 153, 0.4)',
                                fontSize: '0.7rem',
                              }
                            : {
                                background: 'rgba(243, 198, 138, 0.14)',
                                color: '#f3c68a',
                                border: '1px solid rgba(243, 198, 138, 0.35)',
                                fontSize: '0.7rem',
                              }
                        }
                      >
                        {t.activo ? 'Vigente' : 'No vigente'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                      {formatUsd(t.precio)} · {t.cupos_disponibles} cupos · {t.horario}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                    onClick={() => {
                      setEditingTallerId(t.id);
                      const { id: _id, ...rest } = t;
                      setTallerForm(rest);
                    }}
                  >
                    Editar
                  </button>
                </div>
              ))}
            </div>
          </div>

          <MediaguaGalleryAdmin
            config={config}
            onConfigUpdated={(nextCfg) => setConfigLocal(nextCfg)}
            onStatus={(msg, isErr) => {
              setStatusMsg(msg);
              setStatusIsError(Boolean(isErr));
            }}
          />
          </div>
        )}

        {/* TAB 4: INSCRIPCIONES */}
        {activeTab === 'inscripciones' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {inscripciones.length === 0 ? (
              <p style={{ color: 'var(--ink-secondary)' }}>
                Aún no hay inscripciones registradas en Mediagua Studio.
              </p>
            ) : (
              inscripciones.map((i) => (
                <div
                  key={i.id}
                  style={{
                    padding: '1.15rem 1.35rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(12, 18, 18, 0.85)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <strong>{i.nombre_estudiante}</strong>{' '}
                    <span style={{ color: 'var(--ink-muted)', fontSize: '0.84rem' }}>
                      ({i.edad ? `${i.edad} años` : 'Edad N/A'})
                    </span>
                    <div style={{ fontSize: '0.86rem', color: '#9be8e0', marginTop: '0.2rem' }}>
                      {i.taller_titulo}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                      Tel: {i.telefono} · Correo: {i.correo}
                    </div>
                  </div>
                  <a
                    href={buildWhatsAppUrl(
                      i.telefono,
                      `Hola ${i.nombre_estudiante}, te escribimos desde Mediagua Studio para confirmar tu inscripción al taller "${i.taller_titulo}".`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline"
                  >
                    Contactar por WhatsApp
                  </a>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 5: PROYECTOS */}
        {activeTab === 'proyectos' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.1fr)', gap: '2rem' }} className="admin-grid">
            <form
              onSubmit={handleSaveProyecto}
              style={{
                padding: '1.5rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(12, 18, 18, 0.88)',
                border: '1px solid var(--border-petrol)',
              }}
            >
              <h2 style={{ fontSize: '1.2rem', fontWeight: 500, marginBottom: '1rem' }}>
                {editingProyectoId ? 'Editar Proyecto' : 'Nuevo Proyecto Curatorial'}
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Título *</label>
                  <input
                    className="form-input"
                    required
                    value={proyectoForm.titulo}
                    onChange={(e) => setProyectoForm({ ...proyectoForm, titulo: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Slug (URL) *</label>
                  <input
                    className="form-input"
                    required
                    value={proyectoForm.slug}
                    onChange={(e) => setProyectoForm({ ...proyectoForm, slug: e.target.value })}
                    placeholder="quito-quimera"
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Subtítulo</label>
                  <input
                    className="form-input"
                    value={proyectoForm.subtitulo}
                    onChange={(e) => setProyectoForm({ ...proyectoForm, subtitulo: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Año del proyecto</label>
                  <input
                    className="form-input"
                    value={proyectoForm.anio}
                    onChange={(e) => setProyectoForm({ ...proyectoForm, anio: e.target.value })}
                    placeholder="Ej. 2024 o 2022–2024"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Descripción curatorial</label>
                <textarea
                  rows={4}
                  className="form-textarea"
                  value={proyectoForm.descripcion}
                  onChange={(e) => setProyectoForm({ ...proyectoForm, descripcion: e.target.value })}
                />
              </div>

              <ImageSourceField
                label="Añadir imagen a la galería"
                value={proyectoNewImg}
                onChange={(url) => setProyectoNewImg(url)}
                folder="proyectos"
              />
              {proyectoNewImg && (
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ marginBottom: '1rem' }}
                  onClick={() => {
                    setProyectoImgsText((prev) =>
                      prev ? `${prev}\n${proyectoNewImg}` : proyectoNewImg
                    );
                    setProyectoNewImg('');
                  }}
                >
                  <Plus size={14} /> Agregar esta imagen a la lista
                </button>
              )}

              <div className="form-group">
                <label className="form-label">
                  Imágenes de fondo alternantes / cabecera (una por línea)
                </label>
                <textarea
                  rows={4}
                  className="form-textarea"
                  value={proyectoImgsText}
                  onChange={(e) => setProyectoImgsText(e.target.value)}
                />
              </div>

              {/* Editor de subcarpetas por disciplina (Grabado, Cerámica, Intervenciones, etc.) */}
              <div
                style={{
                  marginBottom: '1.25rem',
                  padding: '1rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(15, 61, 62, 0.18)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.75rem',
                  }}
                >
                  <span className="form-label" style={{ marginBottom: 0 }}>
                    Subcarpetas por Disciplina ({proyectoDisciplinas.length})
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '0.28rem 0.7rem', fontSize: '0.74rem' }}
                    onClick={() =>
                      setProyectoDisciplinas((prev) => [
                        ...prev,
                        { slug: '', nombre: '', descripcion: '', imagenes: [] },
                      ])
                    }
                  >
                    <Plus size={13} /> Añadir disciplina
                  </button>
                </div>

                {proyectoDisciplinas.map((disc, dIdx) => (
                  <div
                    key={dIdx}
                    style={{
                      padding: '0.85rem',
                      marginBottom: '0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(6, 10, 10, 0.65)',
                      border: '1px solid rgba(245, 242, 235, 0.1)',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <input
                        className="form-input"
                        placeholder="Nombre (ej. Grabado, Cerámica...)"
                        value={disc.nombre}
                        onChange={(e) =>
                          setProyectoDisciplinas((prev) =>
                            prev.map((item, i) =>
                              i === dIdx ? { ...item, nombre: e.target.value } : item
                            )
                          )
                        }
                      />
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() =>
                          setProyectoDisciplinas((prev) => prev.filter((_, i) => i !== dIdx))
                        }
                        aria-label="Eliminar disciplina"
                      >
                        <Trash2 size={15} color="#f87171" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      className="form-textarea"
                      placeholder="Texto descriptivo de esta disciplina"
                      value={disc.descripcion}
                      style={{ marginBottom: '0.5rem' }}
                      onChange={(e) =>
                        setProyectoDisciplinas((prev) =>
                          prev.map((item, i) =>
                            i === dIdx ? { ...item, descripcion: e.target.value } : item
                          )
                        )
                      }
                    />
                    <textarea
                      rows={3}
                      className="form-textarea"
                      placeholder="Rutas/URLs de imágenes de esta disciplina (una por línea)"
                      value={disc.imagenes.join('\n')}
                      onChange={(e) =>
                        setProyectoDisciplinas((prev) =>
                          prev.map((item, i) =>
                            i === dIdx
                              ? { ...item, imagenes: e.target.value.split('\n') }
                              : item
                          )
                        )
                      }
                    />
                  </div>
                ))}
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                <Save size={16} /> Guardar Proyecto
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {proyectos.map((p) => (
                <div
                  key={p.id}
                  style={{
                    padding: '1rem 1.2rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(12, 18, 18, 0.85)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <strong>{p.titulo}</strong>{' '}
                    <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem' }}>
                      /{p.slug} · {p.imagenes.length} imágenes
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                    onClick={() => {
                      setEditingProyectoId(p.id);
                      const { id: _id, ...rest } = p;
                      setProyectoForm(rest);
                      setProyectoImgsText((p.imagenes || []).join('\n'));
                      setProyectoDisciplinas(p.disciplinas ? [...p.disciplinas] : []);
                    }}
                  >
                    Editar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: CONFIGURACIÓN DEL SITIO */}
        {activeTab === 'configuracion' && (
          <form
            onSubmit={handleSaveConfig}
            style={{
              maxWidth: 780,
              padding: '1.75rem',
              borderRadius: 'var(--radius-lg)',
              background: 'rgba(12, 18, 18, 0.88)',
              border: '1px solid var(--border-petrol)',
            }}
          >
            <h2 style={{ fontSize: '1.25rem', fontWeight: 500, marginBottom: '1.25rem' }}>
              Textos Editoriales, Contacto y Audio
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Correo de contacto</label>
                <input
                  className="form-input"
                  value={configForm.email_contacto}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, email_contacto: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">WhatsApp</label>
                <input
                  className="form-input"
                  value={configForm.whatsapp_numero}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, whatsapp_numero: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                Pistas de audio .mp3 para botón MÚSICA (una ruta por línea)
              </label>
              <textarea
                rows={3}
                className="form-textarea"
                value={audioTracksText}
                onChange={(e) => setAudioTracksText(e.target.value)}
                placeholder="/assets/audio/improvisacion-01.mp3"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Statement Artístico</label>
              <textarea
                rows={7}
                className="form-textarea"
                value={configForm.statement_texto}
                onChange={(e) =>
                  setConfigForm({ ...configForm, statement_texto: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label">Biografía</label>
              <textarea
                rows={7}
                className="form-textarea"
                value={configForm.biografia_texto}
                onChange={(e) =>
                  setConfigForm({ ...configForm, biografia_texto: e.target.value })
                }
              />
            </div>

            <button type="submit" className="btn btn-primary">
              <Save size={16} /> Guardar Configuración
            </button>
          </form>
        )}

        {/* TAB 7: ANALÍTICAS DE TRÁFICO Y CLICS */}
        {activeTab === 'analiticas' && (
          <AnalyticsDashboard
            eventos={eventosAnalitica}
            loading={loadingAnalitica}
            errorMsg={analiticaError}
            onRefresh={() => void loadAdminRecords()}
          />
        )}

        {/* TAB 8: SERVICIOS (GALERÍAS DE MURALES, RETRATOS, TATUAJES Y VHS) */}
        {activeTab === 'servicios' && (
          <ServiciosAdminPanel
            servicios={servicios}
            onRefresh={refreshAll}
            onUpdateLocal={setServiciosLocal}
            notify={notify}
          />
        )}
      </div>

      <style>{`
        @media (max-width: 960px) {
          .admin-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </main>
  );
};
