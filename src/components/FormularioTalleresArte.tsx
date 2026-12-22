import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  Palette,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { buildWhatsAppUrl } from '../lib/supabase';
import { playBubblePop } from '../utils/uiSound';
import './FormularioRefuerzoEscolar.css';

const GRUPOS_MENORES = ['4-6 años', '7-10 años', '11-13 años', '14-17 años'];
const GRUPOS_MAYORES = ['18-21 años', '22-25 años', '60-80 años'];
const TODOS_GRUPOS = [...GRUPOS_MENORES, ...GRUPOS_MAYORES];

const TEMAS_APRENDER = [
  'Dibujo desde 0',
  'Anatomía',
  'Retrato',
  'Paisaje',
  'Animales',
  'Cómic / Manga',
  'Color',
  'Pintura',
  'Creatividad',
  'Técnicas Mixtas',
];

const MOTIVOS_CURSO = [
  'Aprender desde cero',
  'Mejorar mi técnica',
  'Desarrollar mi creatividad',
  'Prepararme para una carrera artística',
  'Quiero relajarme',
  'Me interesa el tatuaje',
  'Otro',
];

const EXPERIENCIA_PREVIA = [
  'Nunca',
  'Sí, una vez',
  'Sí, varios cursos',
  'Soy autodidacta',
];

const TECNICAS_PRACTICADAS = [
  'Dibujo',
  'Pintura Acrílica',
  'Acuarela',
  'Manga / Anime',
  'Ilustración Digital',
  'Escultura',
  'Otro',
];

const ACTIVIDADES_DISFRUTA = [
  'Dibujar observando objetos reales',
  'Inventar Personajes',
  'Pintar',
  'Hacer ejercicios Técnicos',
  'Proyectos Largos',
  'Actividades Libres',
];

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const JORNADAS = ['Mañana (9:00–11:00am)', 'Tarde (15:00–17:00pm)'];
const MODALIDADES = ['Presencial', 'Virtual'];
const MEDIOS_CONOCIO = [
  'Instagram',
  'WhatsApp',
  'TikTok',
  'Recomendación',
  'Vi el local',
  'Google',
  'Otro',
];

export const FormularioTalleresArte: React.FC = () => {
  const { config, registrarInscripcion } = useSiteData();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Paso 1: Datos personales + Grupo de edad (+ Representante si es menor de edad)
  const [nombreEstudiante, setNombreEstudiante] = useState('');
  const [fechaNac, setFechaNac] = useState('');
  const [edad, setEdad] = useState('');
  const [cedula, setCedula] = useState('');
  const [genero, setGenero] = useState('');
  const [otroGenero, setOtroGenero] = useState('');
  const [correo, setCorreo] = useState('');
  const [sector, setSector] = useState('');
  const [grupoEdad, setGrupoEdad] = useState('');
  const [telefonoDirecto, setTelefonoDirecto] = useState('');

  // Representante (solo si es 4-6, 7-10, 11-13 o 14-17)
  const [nombreRep, setNombreRep] = useState('');
  const [parentesco, setParentesco] = useState('');
  const [telefonoRep, setTelefonoRep] = useState('');

  // Paso 2: Experiencia Artística
  const [queAprender, setQueAprender] = useState<string[]>([]);
  const [motivos, setMotivos] = useState<string[]>([]);
  const [otroMotivo, setOtroMotivo] = useState('');
  const [temaObligatorio, setTemaObligatorio] = useState('');
  const [queEsperaLograr, setQueEsperaLograr] = useState('');
  const [importanciaFeedback, setImportanciaFeedback] = useState<number>(5);
  const [cursosAntes, setCursosAntes] = useState('Nunca');

  // Subsección condicional: Sobre tu Práctica Artística (si cursosAntes !== 'Nunca')
  const [tecnicaPracticada, setTecnicaPracticada] = useState('Dibujo');
  const [otraTecnica, setOtraTecnica] = useState('');
  const [nivelAuto, setNivelAuto] = useState<number>(2);
  const [mayorDificultad, setMayorDificultad] = useState('');
  const [actividadesDisfruta, setActividadesDisfruta] = useState<string[]>([]);

  // Paso 3: Conociendo al estudiante + Salud
  const [tiempoLibre, setTiempoLibre] = useState('');
  const [referentes, setReferentes] = useState('');
  const [queInspira, setQueInspira] = useState('');
  const [queCrearia, setQueCrearia] = useState('');
  const [queSuperar, setQueSuperar] = useState('');
  const [condicionMedica, setCondicionMedica] = useState('');
  const [alergias, setAlergias] = useState('');

  // Paso 4: Horarios, Modalidad y Autorizaciones
  const [dia, setDia] = useState('Sábado');
  const [jornada, setJornada] = useState(JORNADAS[0]);
  const [modalidad, setModalidad] = useState('Presencial');
  const [comoConocio, setComoConocio] = useState('Instagram');
  const [otroMedio, setOtroMedio] = useState('');
  const [confirmaInfo, setConfirmaInfo] = useState(true);
  const [autorizaFotos, setAutorizaFotos] = useState<'Sí' | 'No'>('Sí');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedWaUrl, setSubmittedWaUrl] = useState<string | null>(null);

  const esMenor = GRUPOS_MENORES.includes(grupoEdad);
  const tieneExperiencia = cursosAntes !== 'Nunca';
  const datosBaseListos = Boolean(nombreEstudiante.trim() && (edad.trim() || fechaNac));

  const toggleLimited = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    item: string,
    max?: number
  ) => {
    if (list.includes(item)) {
      setList(list.filter((i) => i !== item));
    } else if (!max || list.length < max) {
      setList([...list, item]);
    }
  };

  const validateStep1 = () => {
    if (
      !nombreEstudiante.trim() ||
      !fechaNac ||
      !edad.trim() ||
      !cedula.trim() ||
      !sector.trim() ||
      !genero ||
      !grupoEdad
    ) {
      setErrorMsg('Completa los datos personales, género y grupo de edad del participante.');
      return false;
    }
    if (esMenor && (!nombreRep.trim() || !parentesco.trim() || !telefonoRep.trim())) {
      setErrorMsg(
        'Para estudiantes menores de 18 años es obligatorio completar los datos del representante.'
      );
      return false;
    }
    if (!esMenor && !telefonoDirecto.trim()) {
      setErrorMsg('Por favor ingresa tu número de teléfono / WhatsApp de contacto.');
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const validateStep2 = () => {
    if (queAprender.length === 0 || motivos.length === 0) {
      setErrorMsg('Selecciona al menos un tema que te gustaría aprender y un motivo.');
      return false;
    }
    if (!temaObligatorio.trim() || !queEsperaLograr.trim()) {
      setErrorMsg('Por favor responde qué tema te gustaría abordar y qué esperas lograr.');
      return false;
    }
    if (tieneExperiencia && !mayorDificultad.trim()) {
      setErrorMsg('Cuéntanos cuál es tu mayor dificultad al dibujar o pintar.');
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmaInfo) {
      setErrorMsg('Debes confirmar que la información proporcionada es correcta.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const telefonoFinal = esMenor ? telefonoRep.trim() : telefonoDirecto.trim();
    const tallerTitulo = `Taller de Dibujo y Pintura (${grupoEdad})`;

    const detalles = {
      tipo_formulario: 'talleres_dibujo_pintura',
      fecha_nacimiento: fechaNac,
      cedula: cedula.trim(),
      genero: genero === 'Otro' && otroGenero.trim() ? `Otro: ${otroGenero.trim()}` : genero,
      sector: sector.trim(),
      grupo_edad: grupoEdad,
      representante: esMenor
        ? {
            nombre: nombreRep.trim(),
            parentesco: parentesco.trim(),
            telefono: telefonoRep.trim(),
          }
        : null,
      temas_aprender: queAprender,
      motivos: motivos.map((m) =>
        m === 'Otro' && otroMotivo.trim() ? `Otro: ${otroMotivo.trim()}` : m
      ),
      tema_especifico: temaObligatorio.trim(),
      objetivo_finalizar: queEsperaLograr.trim(),
      importancia_retroalimentacion: importanciaFeedback,
      cursos_anteriores: cursosAntes,
      practica_artistica: tieneExperiencia
        ? {
            tecnica:
              tecnicaPracticada === 'Otro' && otraTecnica.trim()
                ? `Otro: ${otraTecnica.trim()}`
                : tecnicaPracticada,
            nivel: nivelAuto,
            mayor_dificultad: mayorDificultad.trim(),
            actividades_disfruta: actividadesDisfruta,
          }
        : null,
      perfil_estudiante: {
        tiempo_libre: tiempoLibre.trim(),
        referentes: referentes.trim(),
        inspiracion: queInspira.trim(),
        que_crearia: queCrearia.trim(),
        que_superar: queSuperar.trim(),
      },
      salud: {
        condicion_medica: condicionMedica.trim(),
        alergias: alergias.trim(),
      },
      horario: { dia, jornada, modalidad },
      como_conocio:
        comoConocio === 'Otro' && otroMedio.trim()
          ? `Otro: ${otroMedio.trim()}`
          : comoConocio,
      autoriza_fotos_videos: autorizaFotos,
    };

    try {
      await registrarInscripcion({
        taller_id: null,
        taller_titulo: tallerTitulo,
        nombre_estudiante: nombreEstudiante.trim(),
        edad: Number(edad) || null,
        telefono: telefonoFinal,
        correo: correo.trim(),
        detalles_json: detalles,
      });

      const waMsg = `Hola Mediagua Studio, completé el formulario de *Talleres de Dibujo y Pintura*:
• Estudiante: ${nombreEstudiante.trim()} (${edad} años · Grupo ${grupoEdad})
${esMenor ? `• Representante: ${nombreRep.trim()} (${parentesco.trim()})\n` : ''}• Intereses: ${queAprender.join(', ')}
• Horario preferido: ${dia}, ${jornada} (${modalidad})
• Autoriza fotos/videos: ${autorizaFotos}

Quedo atento para confirmar el cupo y enviar el comprobante de transferencia bancaria.`;

      setSubmittedWaUrl(buildWhatsAppUrl(config.whatsapp_numero, waMsg));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error al registrar la inscripción.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedWaUrl) {
    return (
      <div
        style={{
          padding: '2rem',
          borderRadius: 'var(--radius-md)',
          background: 'rgba(15, 61, 62, 0.35)',
          border: '1px solid var(--border-petrol)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <CheckCircle2 size={24} color="#2ea399" />
          <h3 style={{ fontSize: '1.35rem', fontWeight: 500 }}>
            ¡Inscripción a Talleres de Dibujo y Pintura registrada!
          </h3>
        </div>
        <p style={{ color: 'var(--ink-secondary)', lineHeight: 1.7, fontSize: '0.94rem' }}>
          Hemos guardado la ficha de <strong>{nombreEstudiante}</strong> ({grupoEdad}). Recuerda
          que el pago se realiza mediante <strong>transferencia bancaria previa</strong> y debes
          enviar el comprobante al WhatsApp de Mediagua Studio para validar tu matrícula y reservar
          el cupo.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <a
            href={submittedWaUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary"
          >
            <MessageCircle size={17} /> Enviar confirmación por WhatsApp
          </a>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setSubmittedWaUrl(null);
              setStep(1);
            }}
          >
            Nueva inscripción
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="refuerzo-wizard" onSubmit={handleSubmit}>
      <div
        style={{
          padding: '1rem 1.2rem',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(15, 61, 62, 0.2)',
          border: '1px solid var(--border-subtle)',
          fontSize: '0.88rem',
          color: 'var(--ink-secondary)',
          lineHeight: 1.65,
        }}
      >
        <strong style={{ color: '#9be8e0', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Palette size={15} /> Talleres Artísticos de Dibujo y Pintura (Por grupos de edad)
        </strong>
        <p style={{ marginTop: '0.35rem' }}>
          Desarrolla habilidades de dibujo y pintura adaptadas a tus gustos, intereses y nivel en
          grupos reducidos (<strong>2 horas, una vez por semana</strong>). Pago mediante
          transferencia bancaria previa (enviar comprobante por WhatsApp).
        </p>
      </div>

      {/* Stepper */}
      <div className="wizard-stepper">
        {[
          { n: 1, label: '1. Participante' },
          { n: 2, label: '2. Experiencia' },
          { n: 3, label: '3. Perfil y Salud' },
          { n: 4, label: '4. Horario y Cierre' },
        ].map((item) => (
          <div
            key={item.n}
            className={`wizard-step-pill ${
              step === item.n ? 'active' : step > item.n ? 'done' : ''
            }`}
          >
            {item.label}
          </div>
        ))}
      </div>

      {/* PASO 1: DATOS PERSONALES + GRUPO DE EDAD + REPRESENTANTE CONDICIONAL */}
      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
            <div className="form-group">
              <label className="form-label">Nombres Completos del Estudiante *</label>
              <input
                className="form-input"
                required
                value={nombreEstudiante}
                onChange={(e) => setNombreEstudiante(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Fecha de Nacimiento *</label>
              <input
                type="date"
                className="form-input"
                required
                value={fechaNac}
                onChange={(e) => setFechaNac(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Edad *</label>
              <input
                type="number"
                min={4}
                max={95}
                className="form-input"
                required
                value={edad}
                onChange={(e) => setEdad(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Cédula *</label>
              <input
                className="form-input"
                required
                value={cedula}
                onChange={(e) => setCedula(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Correo Electrónico</label>
              <input
                type="email"
                className="form-input"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Sector donde vive *</label>
              <input
                className="form-input"
                required
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="Ej. Sur de Quito / Solanda..."
              />
            </div>
          </div>

          {datosBaseListos && (
            <div className="wizard-progressive-block" style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
                  Género *
                </label>
                <div className="radio-chip-grid">
                  {['Masculino', 'Femenino', 'Prefiero no decirlo', 'Otro'].map((g) => (
                    <button
                      key={g}
                      type="button"
                      className={`radio-chip ${genero === g ? 'active' : ''}`}
                      onClick={() => {
                        playBubblePop('soft');
                        setGenero(g);
                      }}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                {genero === 'Otro' && (
                  <input
                    className="form-input"
                    style={{ marginTop: '0.55rem' }}
                    placeholder="Especifique..."
                    value={otroGenero}
                    onChange={(e) => setOtroGenero(e.target.value)}
                  />
                )}
              </div>

              {genero && (
                <div className="wizard-progressive-block">
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
                    ¿En qué grupo de edad deseas inscribirte? *
                  </label>
                  <div className="radio-chip-grid">
                    {TODOS_GRUPOS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        className={`radio-chip ${grupoEdad === g ? 'active' : ''}`}
                        onClick={() => {
                          playBubblePop('soft');
                          setGrupoEdad(g);
                        }}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Ramificación condicional: menores -> Datos del Representante; mayores -> Teléfono directo */}
              {grupoEdad && (
                <div className="wizard-progressive-block">
                  {esMenor ? (
                    <div
                      style={{
                        padding: '1.15rem',
                        borderRadius: 'var(--radius-md)',
                        background: 'rgba(15, 61, 62, 0.22)',
                        border: '1px solid var(--border-petrol)',
                      }}
                    >
                      <span className="eyebrow" style={{ marginBottom: '0.85rem' }}>
                        Datos Personales del Representante (Requerido para {grupoEdad})
                      </span>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Nombre del Representante *</label>
                          <input
                            className="form-input"
                            required
                            value={nombreRep}
                            onChange={(e) => setNombreRep(e.target.value)}
                          />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Parentesco *</label>
                          <input
                            className="form-input"
                            required
                            value={parentesco}
                            onChange={(e) => setParentesco(e.target.value)}
                          />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Teléfono del Representante *</label>
                          <input
                            className="form-input"
                            required
                            value={telefonoRep}
                            onChange={(e) => setTelefonoRep(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="form-group" style={{ maxWidth: 340 }}>
                      <label className="form-label">Teléfono / WhatsApp de contacto *</label>
                      <input
                        className="form-input"
                        required
                        value={telefonoDirecto}
                        onChange={(e) => setTelefonoDirecto(e.target.value)}
                        placeholder="Ej. 098 456 2950"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* PASO 2: EXPERIENCIA ARTÍSTICA + SUBSECCIÓN CONDICIONAL */}
      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
              ¿Qué es lo que más te gustaría aprender? (Selecciona hasta 3) * — ({queAprender.length}/3)
            </label>
            <div className="radio-chip-grid">
              {TEMAS_APRENDER.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`radio-chip ${queAprender.includes(t) ? 'active' : ''}`}
                  onClick={() => {
                    playBubblePop('soft');
                    toggleLimited(queAprender, setQueAprender, t, 3);
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {queAprender.length > 0 && (
            <div className="wizard-progressive-block">
              <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
                ¿Por qué quieres tomar este curso? (Selecciona todos los que correspondan) *
              </label>
              <div className="radio-chip-grid">
                {MOTIVOS_CURSO.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`radio-chip ${motivos.includes(m) ? 'active' : ''}`}
                    onClick={() => {
                      playBubblePop('soft');
                      toggleLimited(motivos, setMotivos, m);
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {motivos.includes('Otro') && (
                <input
                  className="form-input"
                  style={{ marginTop: '0.55rem' }}
                  placeholder="Cuéntanos tu motivo..."
                  value={otroMotivo}
                  onChange={(e) => setOtroMotivo(e.target.value)}
                />
              )}
            </div>
          )}

          {motivos.length > 0 && (
            <div className="wizard-progressive-block" style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  ¿Hay algún tema que definitivamente te gustaría que abordemos durante el curso? *
                </label>
                <textarea
                  rows={2}
                  className="form-textarea"
                  value={temaObligatorio}
                  onChange={(e) => setTemaObligatorio(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">¿Qué esperas lograr al finalizar el curso? *</label>
                <textarea
                  rows={2}
                  className="form-textarea"
                  value={queEsperaLograr}
                  onChange={(e) => setQueEsperaLograr(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
                  ¿Qué tan importante es para ti recibir retroalimentación personalizada? (1 = Poco · 5 = Muy importante) *
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', maxWidth: 320 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`filter-pill ${importanciaFeedback === n ? 'active' : ''}`}
                      style={{ flex: 1, textAlign: 'center' }}
                      onClick={() => {
                        playBubblePop('soft');
                        setImportanciaFeedback(n);
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
                  ¿Has tomado cursos de arte anteriormente? *
                </label>
                <div className="radio-chip-grid">
                  {EXPERIENCIA_PREVIA.map((exp) => (
                    <button
                      key={exp}
                      type="button"
                      className={`radio-chip ${cursosAntes === exp ? 'active' : ''}`}
                      onClick={() => {
                        playBubblePop('soft');
                        setCursosAntes(exp);
                      }}
                    >
                      {exp}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Ramificación condicional: Sobre tu Práctica Artística (solo si !== Nunca) */}
          {tieneExperiencia && (
            <div
              style={{
                padding: '1.25rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(15, 61, 62, 0.22)',
                border: '1px solid var(--border-petrol)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
              }}
            >
              <span className="eyebrow">Sobre tu Práctica Artística</span>

              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
                  ¿Qué técnica has practicado principalmente? *
                </label>
                <div className="radio-chip-grid">
                  {TECNICAS_PRACTICADAS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`radio-chip ${tecnicaPracticada === t ? 'active' : ''}`}
                      onClick={() => setTecnicaPracticada(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {tecnicaPracticada === 'Otro' && (
                  <input
                    className="form-input"
                    style={{ marginTop: '0.55rem' }}
                    placeholder="¿Qué técnica?"
                    value={otraTecnica}
                    onChange={(e) => setOtraTecnica(e.target.value)}
                  />
                )}
              </div>

              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
                  ¿Cómo calificarías tu nivel? (1 = Principiante · 5 = Avanzado) *
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', maxWidth: 320 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`filter-pill ${nivelAuto === n ? 'active' : ''}`}
                      style={{ flex: 1, textAlign: 'center' }}
                      onClick={() => setNivelAuto(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">¿Cuál es tu mayor dificultad al dibujar o pintar? *</label>
                <textarea
                  rows={2}
                  className="form-textarea"
                  value={mayorDificultad}
                  onChange={(e) => setMayorDificultad(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
                  ¿Qué tipo de actividades disfrutas más?
                </label>
                <div className="radio-chip-grid">
                  {ACTIVIDADES_DISFRUTA.map((act) => (
                    <button
                      key={act}
                      type="button"
                      className={`radio-chip ${actividadesDisfruta.includes(act) ? 'active' : ''}`}
                      onClick={() => toggleLimited(actividadesDisfruta, setActividadesDisfruta, act)}
                    >
                      {act}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PASO 3: CONOCIENDO AL ESTUDIANTE + SALUD */}
      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">¿Qué actividades disfrutas hacer en tu tiempo libre?</label>
            <textarea
              rows={2}
              className="form-textarea"
              value={tiempoLibre}
              onChange={(e) => setTiempoLibre(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">
              ¿Qué artistas, películas, videojuegos, libros o series te gustan?
            </label>
            <input
              className="form-input"
              value={referentes}
              onChange={(e) => setReferentes(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">¿Qué te inspira o llama la atención del arte?</label>
            <textarea
              rows={2}
              className="form-textarea"
              value={queInspira}
              onChange={(e) => setQueInspira(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Si pudieras crear cualquier cosa, ¿qué te gustaría hacer?</label>
            <textarea
              rows={2}
              className="form-textarea"
              value={queCrearia}
              onChange={(e) => setQueCrearia(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">
              ¿Hay algo que quisieras mejorar o superar mediante el dibujo o la pintura?
            </label>
            <textarea
              rows={2}
              className="form-textarea"
              value={queSuperar}
              onChange={(e) => setQueSuperar(e.target.value)}
            />
          </div>

          <div
            style={{
              marginTop: '0.4rem',
              paddingTop: '1rem',
              borderTop: '1px solid rgba(245, 242, 235, 0.1)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.9rem',
            }}
          >
            <span className="eyebrow">Salud y Necesidades (Confidencial)</span>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                ¿Existe alguna condición médica, física o de aprendizaje que debamos conocer para
                brindar un mejor acompañamiento?
              </label>
              <textarea
                rows={2}
                className="form-textarea"
                value={condicionMedica}
                onChange={(e) => setCondicionMedica(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                ¿Presentas alguna alergia a pinturas, solventes u otros materiales? ¿Cuál?
              </label>
              <input
                className="form-input"
                value={alergias}
                onChange={(e) => setAlergias(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {/* PASO 4: HORARIOS, MODALIDAD Y AUTORIZACIONES */}
      {step === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
              ¿Qué día te interesa? *
            </label>
            <div className="radio-chip-grid">
              {DIAS.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`radio-chip ${dia === d ? 'active' : ''}`}
                  onClick={() => setDia(d)}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div>
              <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
                Jornada *
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {JORNADAS.map((j) => (
                  <button
                    key={j}
                    type="button"
                    className={`radio-chip ${jornada === j ? 'active' : ''}`}
                    onClick={() => setJornada(j)}
                  >
                    {j}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
                Modalidad *
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {MODALIDADES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`radio-chip ${modalidad === m ? 'active' : ''}`}
                    onClick={() => setModalidad(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
              ¿Cómo conociste Mediagua Studio?
            </label>
            <div className="radio-chip-grid">
              {MEDIOS_CONOCIO.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`radio-chip ${comoConocio === m ? 'active' : ''}`}
                  onClick={() => setComoConocio(m)}
                >
                  {m}
                </button>
              ))}
            </div>
            {comoConocio === 'Otro' && (
              <input
                className="form-input"
                style={{ marginTop: '0.55rem' }}
                placeholder="¿Cómo nos conociste?"
                value={otroMedio}
                onChange={(e) => setOtroMedio(e.target.value)}
              />
            )}
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.88rem' }}>
            <input
              type="checkbox"
              checked={confirmaInfo}
              onChange={(e) => setConfirmaInfo(e.target.checked)}
              style={{ accentColor: '#1f7a73' }}
            />
            Confirmo que la información proporcionada es correcta *
          </label>

          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
              Autorizo el uso de fotografías o videos tomados durante las actividades únicamente con
              fines educativos y de difusión del estudio.
            </label>
            <div style={{ display: 'flex', gap: '0.65rem' }}>
              {(['Sí', 'No'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`radio-chip ${autorizaFotos === opt ? 'active' : ''}`}
                  style={{ minWidth: 96, textAlign: 'center' }}
                  onClick={() => setAutorizaFotos(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {errorMsg && <p style={{ color: '#f87171', fontSize: '0.86rem' }}>{errorMsg}</p>}

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', paddingTop: '0.5rem' }}>
        {step > 1 ? (
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
          >
            <ArrowLeft size={16} /> Anterior
          </button>
        ) : (
          <span />
        )}

        {step < 4 ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (step === 1 && !validateStep1()) return;
              if (step === 2 && !validateStep2()) return;
              setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
            }}
          >
            Siguiente <ArrowRight size={16} />
          </button>
        ) : (
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Guardando inscripción...' : 'Enviar inscripción a Talleres de Arte'}
          </button>
        )}
      </div>
    </form>
  );
};
