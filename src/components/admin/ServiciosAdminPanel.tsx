import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Servicio } from '../../types/database';
import { ImageSourceField } from './ImageSourceField';

interface ServiciosAdminPanelProps {
  servicios: Servicio[];
  onRefresh: () => Promise<void>;
  onUpdateLocal: (updater: (prev: Servicio[]) => Servicio[]) => void;
  notify: (msg: string, isError?: boolean) => void;
}

function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov)$/i.test(url);
}

export const ServiciosAdminPanel: React.FC<ServiciosAdminPanelProps> = ({
  servicios,
  onRefresh,
  onUpdateLocal,
  notify,
}) => {
  const [selectedId, setSelectedId] = useState<string>(servicios[0]?.id || '');
  const activeServicio = servicios.find((s) => s.id === selectedId) || servicios[0] || null;

  const [nombre, setNombre] = useState<string>(activeServicio?.nombre || '');
  const [descripcion, setDescripcion] = useState<string>(activeServicio?.descripcion || '');
  const [mensajeWa, setMensajeWa] = useState<string>(activeServicio?.mensaje_whatsapp || '');
  const [imagenes, setImagenes] = useState<string[]>(activeServicio?.imagenes || []);
  const [nuevaImagen, setNuevaImagen] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const selectServicio = (s: Servicio) => {
    setSelectedId(s.id);
    setNombre(s.nombre);
    setDescripcion(s.descripcion);
    setMensajeWa(s.mensaje_whatsapp || '');
    setImagenes([...(s.imagenes || [])]);
    setNuevaImagen('');
  };

  const handleAddImage = () => {
    const clean = nuevaImagen.trim();
    if (!clean) return;
    setImagenes((prev) => [...prev, clean]);
    setNuevaImagen('');
  };

  const handleRemoveImage = (idx: number) => {
    setImagenes((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleMoveImage = (idx: number, direction: -1 | 1) => {
    setImagenes((prev) => {
      const target = idx + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeServicio) return;
    setSaving(true);

    const cleanedImages = imagenes.map((u) => u.trim()).filter(Boolean);
    const payload = {
      nombre: nombre.trim() || activeServicio.nombre,
      descripcion: descripcion.trim(),
      mensaje_whatsapp: mensajeWa.trim(),
      imagenes: cleanedImages,
    };

    try {
      if (supabase) {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          activeServicio.id
        );
        const query = isUuid
          ? supabase.from('servicios').update(payload).eq('id', activeServicio.id).select('id')
          : supabase
              .from('servicios')
              .update(payload)
              .eq('slug', activeServicio.slug)
              .select('id');

        const { data, error } = await query;
        if (error) {
          notify(`Error de Supabase al guardar servicio: ${error.message}`, true);
          return;
        }
        if (!data || data.length === 0) {
          notify(
            'No se encontró este servicio en Supabase. Asegúrate de haber ejecutado seed.sql o de tener permisos de administrador.',
            true
          );
          return;
        }
        await onRefresh();
      } else {
        onUpdateLocal((prev) =>
          prev.map((s) => (s.id === activeServicio.id ? { ...s, ...payload } : s))
        );
      }

      notify(`¡Galería y datos de "${payload.nombre}" actualizados correctamente!`);
    } finally {
      setSaving(false);
    }
  };

  if (!activeServicio) {
    return (
      <p style={{ color: 'var(--ink-secondary)' }}>
        No hay servicios cargados para editar todavía.
      </p>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
      {/* Selector de servicio (Murales, Retratos, Tatuajes, VHS) */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
        {servicios.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`filter-pill ${activeServicio.id === s.id ? 'active' : ''}`}
            style={{ padding: '0.45rem 0.95rem', fontSize: '0.84rem' }}
            onClick={() => selectServicio(s)}
          >
            {s.nombre} ({(s.imagenes || []).length})
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSave}
        style={{
          padding: '1.5rem',
          borderRadius: 'var(--radius-md)',
          background: 'rgba(12, 18, 18, 0.88)',
          border: '1px solid var(--border-petrol)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.15rem',
        }}
      >
        <div>
          <span className="eyebrow" style={{ fontSize: '0.7rem' }}>
            Editando Servicio · {activeServicio.slug}
          </span>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 500, marginTop: '0.25rem' }}>
            {activeServicio.nombre}
          </h2>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Nombre del servicio</label>
          <input
            className="form-input"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Descripción pública</label>
          <textarea
            rows={3}
            className="form-textarea"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Mensaje prellenado de WhatsApp</label>
          <input
            className="form-input"
            value={mensajeWa}
            onChange={(e) => setMensajeWa(e.target.value)}
          />
        </div>

        {/* Gestor visual de galería de fotos/videos */}
        <div
          style={{
            padding: '1rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(6, 10, 10, 0.65)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span className="eyebrow" style={{ fontSize: '0.72rem' }}>
              Galería de imágenes de {activeServicio.nombre} ({imagenes.length})
            </span>
            <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
              Usa las flechas para elegir qué foto aparece primero
            </span>
          </div>

          {imagenes.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Aún no hay fotos en esta galería. Sube o agrega una abajo.
            </p>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))',
                gap: '0.85rem',
              }}
            >
              {imagenes.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  style={{
                    borderRadius: '10px',
                    overflow: 'hidden',
                    background: 'rgba(15, 22, 22, 0.9)',
                    border: '1px solid rgba(245, 242, 235, 0.14)',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div style={{ aspectRatio: '4 / 3', background: '#050505', overflow: 'hidden' }}>
                    {isVideoUrl(url) ? (
                      <video
                        src={url}
                        muted
                        playsInline
                        preload="metadata"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <img
                        src={url}
                        alt={`${activeServicio.nombre} #${idx + 1}`}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    )}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.45rem 0.55rem',
                      gap: '0.35rem',
                    }}
                  >
                    <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                      #{idx + 1}
                    </span>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '0.25rem' }}
                        disabled={idx === 0}
                        onClick={() => handleMoveImage(idx, -1)}
                        title="Mover antes"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '0.25rem' }}
                        disabled={idx === imagenes.length - 1}
                        onClick={() => handleMoveImage(idx, 1)}
                        title="Mover después"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '0.25rem' }}
                        onClick={() => handleRemoveImage(idx)}
                        title="Quitar foto de esta galería"
                      >
                        <Trash2 size={14} color="#f87171" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Agregar nueva foto (subir desde PC o ruta local) */}
          <div
            style={{
              paddingTop: '0.85rem',
              borderTop: '1px solid rgba(245, 242, 235, 0.1)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.55rem',
            }}
          >
            <ImageSourceField
              label={`Agregar nueva foto a ${activeServicio.nombre}`}
              value={nuevaImagen}
              onChange={(url) => setNuevaImagen(url)}
              folder={`servicios/${activeServicio.slug}`}
            />
            <button
              type="button"
              className="btn btn-outline"
              style={{ alignSelf: 'flex-start', padding: '0.45rem 0.95rem', fontSize: '0.82rem' }}
              disabled={!nuevaImagen.trim()}
              onClick={handleAddImage}
            >
              <Plus size={15} /> Añadir foto a la galería
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ alignSelf: 'flex-start', padding: '0.75rem 1.4rem' }}
          disabled={saving}
        >
          <Save size={16} /> {saving ? 'Guardando cambios...' : `Guardar cambios de ${activeServicio.nombre}`}
        </button>
      </form>
    </div>
  );
};
