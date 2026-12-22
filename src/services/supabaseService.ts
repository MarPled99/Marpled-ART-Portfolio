import { INITIAL_OBRAS, INITIAL_SERVICIOS } from '../data/mockData';
import { supabase } from '../lib/supabase';
import { CategoriaObra, Obra, Servicio } from '../types/database';

export interface ObrasQueryOptions {
  disciplina?: CategoriaObra | 'todas';
  soloDisponibles?: boolean;
}

export interface QueryResult<T> {
  data: T[];
  error: string | null;
  fromFallback: boolean;
}

/**
 * Consulta la tabla `obras` en Supabase aplicando filtros por disciplina (`categoria`)
 * y disponibilidad (`estado = 'disponible'`).
 */
export async function fetchObrasFromSupabase(
  options: ObrasQueryOptions = {}
): Promise<QueryResult<Obra>> {
  const { disciplina = 'todas', soloDisponibles = false } = options;

  const applyLocalFilter = (list: Obra[]) =>
    list.filter((o) => {
      if (disciplina !== 'todas' && o.categoria !== disciplina) return false;
      if (soloDisponibles && o.estado !== 'disponible') return false;
      return true;
    });

  if (!supabase) {
    return {
      data: applyLocalFilter(INITIAL_OBRAS),
      error: null,
      fromFallback: true,
    };
  }

  try {
    let query = supabase.from('obras').select('*').order('orden', { ascending: true });

    if (disciplina !== 'todas') {
      query = query.eq('categoria', disciplina);
    }
    if (soloDisponibles) {
      query = query.eq('estado', 'disponible');
    }

    const { data, error } = await query;

    if (error) {
      return {
        data: applyLocalFilter(INITIAL_OBRAS),
        error: `No pudimos conectar con la tabla "obras" en Supabase (${error.message}). Mostrando catálogo de respaldo local.`,
        fromFallback: true,
      };
    }

    if (!data || data.length === 0) {
      return {
        data: [],
        error: null,
        fromFallback: false,
      };
    }

    return {
      data: data as Obra[],
      error: null,
      fromFallback: false,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Error de red desconocido';
    return {
      data: applyLocalFilter(INITIAL_OBRAS),
      error: `Error de conexión al consultar "obras" (${detail}). Mostrando catálogo de respaldo local.`,
      fromFallback: true,
    };
  }
}

/**
 * Consulta la tabla `servicios` en Supabase filtrando por `activo = true`.
 */
export async function fetchServiciosFromSupabase(
  soloActivos: boolean = true
): Promise<QueryResult<Servicio>> {
  if (!supabase) {
    return {
      data: INITIAL_SERVICIOS,
      error: null,
      fromFallback: true,
    };
  }

  try {
    let query = supabase.from('servicios').select('*').order('orden', { ascending: true });

    if (soloActivos) {
      query = query.eq('activo', true);
    }

    let { data, error } = await query;

    // Si falla por columna "activo" faltante en caché/esquema, reintentar sin filtro activo
    if (error && soloActivos) {
      const retry = await supabase
        .from('servicios')
        .select('*')
        .order('orden', { ascending: true });
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      console.warn('[Servicios] Fallback local por error en Supabase:', error.message);
      return {
        data: INITIAL_SERVICIOS,
        error: null,
        fromFallback: true,
      };
    }

    if (!data || data.length === 0) {
      return {
        data: INITIAL_SERVICIOS,
        error: null,
        fromFallback: true,
      };
    }

    return {
      data: data as Servicio[],
      error: null,
      fromFallback: false,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Error de red desconocido';
    console.warn('[Servicios] Fallback local por error de conexión:', detail);
    return {
      data: INITIAL_SERVICIOS,
      error: null,
      fromFallback: true,
    };
  }
}
