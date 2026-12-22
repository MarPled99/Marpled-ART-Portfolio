import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { MEDIAGUA_ESPACIO_IMAGENES } from '../../data/mockData';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { ConfiguracionSitio } from '../../types/database';
import { ImageSourceField } from './ImageSourceField';

interface MediaguaGalleryAdminProps {
  config: ConfiguracionSitio;
  onConfigUpdated: (nextConfig: ConfiguracionSitio) => void;
  onStatus: (msg: string, isError?: boolean) => void;
}

const isVideo = (url: string) => /\.(mp4|webm|mov)(\?.*)?$/i.test(url);

export const MediaguaGalleryAdmin: React.FC<MediaguaGalleryAdminProps> = ({
  config,
  onConfigUpdated,
  onStatus,
}) => {
  const [imagenes, setImagenes] = useState<string[]>(() =>
    config.mediagua_galeria && config.mediagua_galeria.length > 0
      ? config.mediagua_galeria
      : [...MEDIAGUA_ESPACIO_IMAGENES]
  );
  const [nuevaUrl, setNuevaUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (config.mediagua_galeria && config.mediagua_galeria.length > 0) {
      setImagenes(config.mediagua_galeria);
    }
  }, [config.mediagua_galeria]);

  const handleAdd = () => {
    const clean = nuevaUrl.trim();
    if (!clean) return;
    setImagenes((prev) => [...prev, clean]);
    setNuevaUrl('');
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    setImagenes((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleDelete = (index: number) => {
    setImagenes((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = async () => {
    setSaving(true);
    const nextConfig: ConfiguracionSitio = {
      ...config,
      mediagua_galeria: imagenes,
    };

    if (supabase && isSupabaseConfigured) {
      const { error } = await supabase
        .from('configuracion_sitio')
        .upsert({ id: 1, mediagua_galeria: imagenes }, { onConflict: 'id' });
      if (error) {
        onStatus(
          `No se pudo guardar en Supabase: ${error.message}. Ejecuta el SQL de la columna mediagua_galeria en Supabase.`,
          true
        );
        setSaving(false);
        return;
      }
    }

    onConfigUpdated(nextConfig);
    onStatus('Galería de Mediagua Studio actualizada correctamente.');
    setSaving(false);
  };

  return (
    <div
      style={{
        marginTop: '2.2rem',
        padding: '1.5rem',
        borderRadius: 'var(--radius-md)',
        background: 'rgba(12, 18, 18, 0.88)',
        border: '1px solid var(--border-petrol)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1rem',
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 500, margin: 0 }}>
            Galería de Mediagua Studio ({imagenes.length} elementos)
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: '0.3rem' }}>
            Sube nuevas fotografías, reordena cuál sale primero o elimina imágenes de la galería
            principal de Mediagua Studio.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSave}
          disabled={saving}
        >
          <Save size={16} /> {saving ? 'Guardando...' : 'Guardar galería'}
        </button>
      </div>

      {/* Agregar nueva imagen */}
      <div
        style={{
          padding: '1rem',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(5, 8, 8, 0.65)',
          border: '1px solid var(--border-subtle)',
          marginBottom: '1.25rem',
        }}
      >
        <ImageSourceField
          label="Agregar nueva foto a la galería de Mediagua Studio"
          value={nuevaUrl}
          onChange={setNuevaUrl}
          folder="mediagua-studio"
        />
        <button
          type="button"
          className="btn btn-outline"
          onClick={handleAdd}
          disabled={!nuevaUrl.trim()}
          style={{ marginTop: '0.25rem' }}
        >
          <Plus size={15} /> Añadir a la galería
        </button>
      </div>

      {/* Lista visual de imágenes */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
          gap: '0.85rem',
        }}
      >
        {imagenes.map((url, idx) => (
          <div
            key={`${url}-${idx}`}
            style={{
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-subtle)',
              background: 'rgba(5, 8, 8, 0.72)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                position: 'relative',
                aspectRatio: '4 / 3',
                background: '#050808',
                overflow: 'hidden',
              }}
            >
              {isVideo(url) ? (
                <video
                  src={url}
                  muted
                  playsInline
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <img
                  src={url}
                  alt={`Mediagua ${idx + 1}`}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              )}
              <span
                style={{
                  position: 'absolute',
                  top: '0.35rem',
                  left: '0.35rem',
                  fontSize: '0.7rem',
                  padding: '0.15rem 0.45rem',
                  borderRadius: '999px',
                  background: 'rgba(5, 8, 8, 0.85)',
                  color: '#9be8e0',
                  border: '1px solid rgba(155, 232, 224, 0.35)',
                }}
              >
                #{idx + 1}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.45rem',
                gap: '0.35rem',
              }}
            >
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: '0.25rem 0.4rem' }}
                  disabled={idx === 0}
                  onClick={() => handleMove(idx, -1)}
                  title="Mover antes"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: '0.25rem 0.4rem' }}
                  disabled={idx === imagenes.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  title="Mover después"
                >
                  <ArrowDown size={13} />
                </button>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                style={{
                  padding: '0.25rem 0.45rem',
                  borderColor: 'rgba(232, 118, 118, 0.4)',
                  color: '#f09595',
                }}
                onClick={() => handleDelete(idx)}
                title="Quitar imagen"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
