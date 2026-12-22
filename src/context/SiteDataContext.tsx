import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_CONFIG,
  INITIAL_OBRAS,
  INITIAL_PROYECTOS,
  INITIAL_SERVICIOS,
  INITIAL_TALLERES,
} from '../data/mockData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  fetchObrasFromSupabase,
  fetchServiciosFromSupabase,
} from '../services/supabaseService';
import {
  ConfiguracionSitio,
  InscripcionTaller,
  Obra,
  PedidoObra,
  Proyecto,
  Servicio,
  TallerMediagua,
} from '../types/database';

interface SiteDataContextValue {
  obras: Obra[];
  proyectos: Proyecto[];
  servicios: Servicio[];
  talleres: TallerMediagua[];
  config: ConfiguracionSitio;
  pedidosDemo: PedidoObra[];
  inscripcionesDemo: InscripcionTaller[];
  loading: boolean;
  isLiveSupabase: boolean;
  refreshAll: () => Promise<void>;
  registrarPedido: (
    payload: Omit<PedidoObra, 'id' | 'fecha' | 'estado_pedido'>
  ) => Promise<void>;
  registrarInscripcion: (
    payload: Omit<InscripcionTaller, 'id' | 'fecha'>
  ) => Promise<void>;
  setObrasLocal: React.Dispatch<React.SetStateAction<Obra[]>>;
  setProyectosLocal: React.Dispatch<React.SetStateAction<Proyecto[]>>;
  setServiciosLocal: React.Dispatch<React.SetStateAction<Servicio[]>>;
  setTalleresLocal: React.Dispatch<React.SetStateAction<TallerMediagua[]>>;
  setConfigLocal: React.Dispatch<React.SetStateAction<ConfiguracionSitio>>;
  setPedidosDemo: React.Dispatch<React.SetStateAction<PedidoObra[]>>;
  setInscripcionesDemo: React.Dispatch<React.SetStateAction<InscripcionTaller[]>>;
}

const SiteDataContext = createContext<SiteDataContextValue | null>(null);

const DEMO_ORDERS_KEY = 'marpled_demo_pedidos_v1';
const DEMO_INSCRIPTIONS_KEY = 'marpled_demo_inscripciones_v1';

function readLocalArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

export const SiteDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [obras, setObras] = useState<Obra[]>(INITIAL_OBRAS);
  const [proyectos, setProyectos] = useState<Proyecto[]>(INITIAL_PROYECTOS);
  const [servicios, setServicios] = useState<Servicio[]>(INITIAL_SERVICIOS);
  const [talleres, setTalleres] = useState<TallerMediagua[]>(INITIAL_TALLERES);
  const [config, setConfig] = useState<ConfiguracionSitio>(DEFAULT_CONFIG);
  const [pedidosDemo, setPedidosDemo] = useState<PedidoObra[]>(() =>
    readLocalArray<PedidoObra>(DEMO_ORDERS_KEY)
  );
  const [inscripcionesDemo, setInscripcionesDemo] = useState<InscripcionTaller[]>(() =>
    readLocalArray<InscripcionTaller>(DEMO_INSCRIPTIONS_KEY)
  );
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    try {
      localStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(pedidosDemo));
    } catch {
      // ignore storage errors
    }
  }, [pedidosDemo]);

  useEffect(() => {
    try {
      localStorage.setItem(DEMO_INSCRIPTIONS_KEY, JSON.stringify(inscripcionesDemo));
    } catch {
      // ignore storage errors
    }
  }, [inscripcionesDemo]);

  const refreshAll = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [obrasRes, serviciosRes, proyectosRes, talleresRes, configRes] =
        await Promise.all([
          fetchObrasFromSupabase(),
          fetchServiciosFromSupabase(true),
          supabase.from('proyectos').select('*').order('orden', { ascending: true }),
          supabase
            .from('talleres_mediagua')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase.from('configuracion_sitio').select('*').eq('id', 1).maybeSingle(),
        ]);

      if (!obrasRes.error && obrasRes.data.length > 0) {
        setObras(obrasRes.data);
      }
      if (!serviciosRes.error && serviciosRes.data.length > 0) {
        setServicios(serviciosRes.data);
      }
      if (!proyectosRes.error && proyectosRes.data && proyectosRes.data.length > 0) {
        setProyectos(proyectosRes.data as Proyecto[]);
      }
      if (!talleresRes.error && talleresRes.data && talleresRes.data.length > 0) {
        const dbTalleres = talleresRes.data as TallerMediagua[];
        const hasRefuerzo = dbTalleres.some((t) =>
          t.titulo.toLowerCase().includes('refuerzo')
        );
        const seedRefuerzo = INITIAL_TALLERES.find((t) =>
          t.titulo.toLowerCase().includes('refuerzo')
        );
        setTalleres(
          !hasRefuerzo && seedRefuerzo ? [...dbTalleres, seedRefuerzo] : dbTalleres
        );
      }
      if (!configRes.error && configRes.data) {
        setConfig({ ...DEFAULT_CONFIG, ...(configRes.data as Partial<ConfiguracionSitio>) });
      }
    } catch (err) {
      console.warn('Error cargando datos de Supabase, usando respaldo local:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const registrarPedido = useCallback(
    async (payload: Omit<PedidoObra, 'id' | 'fecha' | 'estado_pedido'>) => {
      if (supabase) {
        const { error } = await supabase.from('pedidos_obras').insert({
          obra_id: payload.obra_id,
          obra_titulo: payload.obra_titulo,
          cantidad: payload.cantidad,
          precio_unitario: payload.precio_unitario ?? null,
          nombre_cliente: payload.nombre_cliente,
          contacto_cliente: payload.contacto_cliente,
          ciudad: payload.ciudad,
          estado_pedido: 'pendiente',
        });
        if (error) {
          throw new Error(error.message);
        }
        return;
      }

      // Modo demo local (sin descontar stock automáticamente)
      const nuevoPedido: PedidoObra = {
        ...payload,
        id: `demo-order-${Date.now()}`,
        fecha: new Date().toISOString(),
        estado_pedido: 'pendiente',
      };
      setPedidosDemo((prev) => [nuevoPedido, ...prev]);
    },
    []
  );

  const registrarInscripcion = useCallback(
    async (payload: Omit<InscripcionTaller, 'id' | 'fecha'>) => {
      if (supabase) {
        const { error } = await supabase.from('inscripciones_talleres').insert({
          taller_id: payload.taller_id,
          taller_titulo: payload.taller_titulo,
          nombre_estudiante: payload.nombre_estudiante,
          edad: payload.edad,
          telefono: payload.telefono,
          correo: payload.correo,
          detalles_json: payload.detalles_json ?? {},
        });
        if (error) {
          throw new Error(error.message);
        }
        return;
      }

      const nuevaInscripcion: InscripcionTaller = {
        ...payload,
        id: `demo-insc-${Date.now()}`,
        fecha: new Date().toISOString(),
      };
      setInscripcionesDemo((prev) => [nuevaInscripcion, ...prev]);
    },
    []
  );

  return (
    <SiteDataContext.Provider
      value={{
        obras,
        proyectos,
        servicios,
        talleres,
        config,
        pedidosDemo,
        inscripcionesDemo,
        loading,
        isLiveSupabase: isSupabaseConfigured,
        refreshAll,
        registrarPedido,
        registrarInscripcion,
        setObrasLocal: setObras,
        setProyectosLocal: setProyectos,
        setServiciosLocal: setServicios,
        setTalleresLocal: setTalleres,
        setConfigLocal: setConfig,
        setPedidosDemo,
        setInscripcionesDemo,
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
};

export function useSiteData(): SiteDataContextValue {
  const ctx = useContext(SiteDataContext);
  if (!ctx) {
    throw new Error('useSiteData debe usarse dentro de SiteDataProvider');
  }
  return ctx;
}
