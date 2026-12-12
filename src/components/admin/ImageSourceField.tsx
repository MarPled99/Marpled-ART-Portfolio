import React, { useState } from 'react';
import { FolderOpen, Upload } from 'lucide-react';
import { LOCAL_ASSET_PRESETS } from '../../data/mockData';
import { isSupabaseConfigured, uploadImageToStorage } from '../../lib/supabase';

interface ImageSourceFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder: string;
}

export const ImageSourceField: React.FC<ImageSourceFieldProps> = ({
  label,
  value,
  onChange,
  folder,
}) => {
  const [mode, setMode] = useState<'local' | 'upload'>('local');
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadErr(null);

    if (!isSupabaseConfigured) {
      // Vista previa local temporal en modo demo
      const previewUrl = URL.createObjectURL(file);
      onChange(previewUrl);
      setUploadErr(
        'Modo demo local: se generó una vista previa temporal. Al conectar Supabase, se subirá al bucket portfolio-media.'
      );
      return;
    }

    setUploading(true);
    try {
      const publicUrl = await uploadImageToStorage(file, folder);
      onChange(publicUrl);
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : 'Error al subir archivo');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="form-group">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
        <label className="form-label" style={{ marginBottom: 0 }}>
          {label}
        </label>
        <div style={{ display: 'flex', gap: '0.35rem' }}>
          <button
            type="button"
            className={`filter-pill ${mode === 'local' ? 'active' : ''}`}
            style={{ padding: '0.25rem 0.65rem', fontSize: '0.72rem' }}
            onClick={() => setMode('local')}
          >
            <FolderOpen size={12} style={{ display: 'inline', marginRight: 4 }} />
            Ruta /assets/
          </button>
          <button
            type="button"
            className={`filter-pill ${mode === 'upload' ? 'active' : ''}`}
            style={{ padding: '0.25rem 0.65rem', fontSize: '0.72rem' }}
            onClick={() => setMode('upload')}
          >
            <Upload size={12} style={{ display: 'inline', marginRight: 4 }} />
            Subir a Storage
          </button>
        </div>
      </div>

      {mode === 'local' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          <input
            className="form-input"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="/assets/obras-disponibles/pintura/mi-obra.jpg o https://..."
          />
          <select
            className="form-select"
            value=""
            onChange={(e) => {
              if (e.target.value) onChange(e.target.value);
            }}
          >
            <option value="">— O elegir un archivo local de MarPled Portafolio WEB —</option>
            {LOCAL_ASSET_PRESETS.map((path) => (
              <option key={path} value={path}>
                {path.replace('/assets/', '')}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
            className="form-input"
          />
          {uploading && (
            <span style={{ fontSize: '0.8rem', color: 'var(--petrol-glow)' }}>
              Subiendo imagen al bucket portfolio-media...
            </span>
          )}
          {uploadErr && (
            <span style={{ fontSize: '0.8rem', color: '#f4cf80' }}>{uploadErr}</span>
          )}
        </div>
      )}

      {value && (
        <div
          style={{
            marginTop: '0.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.5rem',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(0, 0, 0, 0.45)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <img
            src={value}
            alt="Vista previa"
            style={{
              width: 64,
              height: 64,
              objectFit: 'cover',
              borderRadius: 6,
              background: '#000',
            }}
          />
          <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', wordBreak: 'break-all' }}>
            Vista previa activa: <br />
            <code>{value}</code>
          </div>
        </div>
      )}
    </div>
  );
};
