export type CategoriaObra = 'dibujo' | 'pintura' | 'grabado' | 'prints';
export type EstadoObra = 'disponible' | 'vendido';
export type EstadoPedido = 'pendiente' | 'confirmado' | 'cancelado';

export interface ProyectoDisciplina {
  slug: string;
  nombre: string;
  descripcion: string;
  imagenes: string[];
}

export interface PrintMedidaOption {
  medida: string;
  disponible: boolean;
  precio?: number | null;
}

export interface PrintPapelOption {
  nombre: string;
  imagen: string;
  medida?: string | null;
  precio?: number | null;
  precio_extra?: number | null;
}

export interface Obra {
  id: string;
  titulo: string;
  categoria: CategoriaObra;
  anio: number;
  tecnica: string;
  soporte: string;
  dimensiones: string;
  enmarcado?: boolean;
  dimensiones_con_marco?: string | null;
  precio_con_marco?: number | null;
  print_medidas?: PrintMedidaOption[];
  print_papeles?: PrintPapelOption[];
  serie?: string | null;
  precio: number | null;
  estado: EstadoObra;
  es_seriada: boolean;
  stock: number;
  imagen_principal: string;
  imagenes_detalle: string[];
  mostrar_en_espiral: boolean;
  orden: number;
  created_at?: string;
}

export interface Proyecto {
  id: string;
  slug: string;
  titulo: string;
  subtitulo: string;
  descripcion: string;
  anio: string;
  imagenes: string[];
  disciplinas?: ProyectoDisciplina[];
  mostrar_en_espiral: boolean;
  orden: number;
  created_at?: string;
}

export interface Servicio {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  imagenes: string[];
  mensaje_whatsapp: string;
  activo?: boolean;
  orden: number;
  created_at?: string;
}

export interface TallerMediagua {
  id: string;
  titulo: string;
  descripcion: string;
  horario: string;
  fechas: string;
  modalidad?: string;
  precio: number | null;
  cupos_disponibles: number;
  imagen: string;
  brochure_url?: string | null;
  activo: boolean;
  created_at?: string;
}

export interface PedidoObra {
  id: string;
  obra_id: string | null;
  obra_titulo: string;
  cantidad: number;
  precio_unitario?: number | null;
  nombre_cliente: string;
  contacto_cliente: string;
  ciudad: string;
  fecha: string;
  estado_pedido: EstadoPedido;
}

export interface InscripcionTaller {
  id: string;
  taller_id: string | null;
  taller_titulo: string;
  nombre_estudiante: string;
  edad: number | null;
  telefono: string;
  correo: string;
  detalles_json?: Record<string, unknown> | null;
  fecha: string;
}

export interface ConfiguracionSitio {
  id: number;
  statement_texto: string;
  biografia_texto: string;
  email_contacto: string;
  whatsapp_numero: string;
  pistas_audio: string[];
  drive_url: string;
  instagram_url: string;
  tiktok_url: string;
  mediagua_galeria?: string[];
}

export interface EventoAnalitica {
  id: string;
  session_id: string;
  tipo: 'pageview' | 'click';
  ruta: string;
  elemento: string;
  dispositivo: 'mobile' | 'desktop';
  referrer: string;
  ubicacion?: string;
  created_at: string;
}

export interface SpiralItem {
  id: string;
  type: 'obra' | 'proyecto';
  title: string;
  subtitle: string;
  image: string;
  route: string;
}
