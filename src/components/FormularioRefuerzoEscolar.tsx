import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { buildWhatsAppUrl } from '../lib/supabase';
import { playBubblePop } from '../utils/uiSound';
import './FormularioRefuerzoEscolar.css';

type AgeGroupId = '4-6' | '7-9' | '10-12';

interface ProgramaRefuerzo {
  id: string;
  nombre: string;
  objetivo: string;
  proyectoCreador: string;
  youtubeId: string;
  preguntaTema: string;
  temas: string[];
  incluyeDificultad?: boolean;
}

const PROGRAMAS_POR_EDAD: Record<
  AgeGroupId,
  { label: string; preguntaPrograma: string; programas: ProgramaRefuerzo[] }
> = {
  '4-6': {
    label: '4 a 6 años',
    preguntaPrograma: '¿Qué habilidades le gustaría fortalecer principalmente?',
    programas: [
      {
        id: 'logico-4-6',
        nombre: 'Pensamiento Lógico',
        objetivo:
          'Desarrollar el razonamiento lógico-matemático inicial mediante la identificación y representación visual de secuencias y reglas de clasificación.',
        proyectoCreador:
          'Lámina cromática de seriaciones y Álbum ilustrado de clasificación de objetos por categorías.',
        youtubeId: 'WfK5yVlf5Ms',
        preguntaTema: '¿Qué tema desea reforzar?',
        temas: ['Secuencias', 'Clasificaciones', 'Patrones', 'Me gustaría trabajar los tres temas'],
        incluyeDificultad: true,
      },
      {
        id: 'lenguaje-4-6',
        nombre: 'Lenguaje',
        objetivo:
          'Potenciar la expresión verbal y la comprensión lectora temprana mediante la secuencia gráfica de acciones y el diseño de diálogos simples.',
        proyectoCreador:
          'Mini-tira cómica de 3 viñetas sobre una historia creada por el niño e ilustrada de forma autónoma.',
        youtubeId: 'a2EnTf5NISo',
        preguntaTema: '¿Qué desea fortalecer?',
        temas: ['Contar historias', 'Vocabulario', 'Comprensión de Cuentos', 'Todo el programa'],
      },
      {
        id: 'ciencias-4-6',
        nombre: 'Ciencias Naturales',
        objetivo:
          'Comprender la estructura botánica, la biodiversidad de animales y los ciclos estacionales a través de la exploración táctil y la pigmentación con agua.',
        proyectoCreador:
          'Herbario de arte botánico en acuarela y retablo de las 4 estaciones elaborado con collage de elementos naturales.',
        youtubeId: 'FMd1uWwSQBg',
        preguntaTema: '¿Qué tema despierta mayor interés?',
        temas: ['Plantas', 'Animales', 'Estaciones del Año', 'Todo el programa'],
      },
    ],
  },
  '7-9': {
    label: '7 a 9 años',
    preguntaPrograma: '¿Qué programa desea conocer?',
    programas: [
      {
        id: 'mate-7-9',
        nombre: 'Matemática Visual',
        objetivo:
          'Visualizar y manipular conceptos abstractos de geometría y fracciones mediante la construcción estética de patrones simétricos y particiones espaciales.',
        proyectoCreador:
          'Vitral geométrico en papel celofán para descomposición de fracciones y Mandala caleidoscópico fraccionario.',
        youtubeId: 'oY0wK5f9wuw',
        preguntaTema: '¿Qué tema le gustaría reforzar?',
        temas: ['Fracciones', 'Geometría', 'Medidas', 'Todo el Programa'],
      },
      {
        id: 'ciencia-7-9',
        nombre: 'Ciencia Ilustrada',
        objetivo:
          'Comprender el funcionamiento del cuerpo humano, la interdependencia en los ecosistemas y la escala del Sistema Solar mediante la diagramación analítica.',
        proyectoCreador:
          'Mapa corporal a escala con sistemas internos en capas transparentes y Póster infográfico del Sistema Solar.',
        youtubeId: 'p4fEAIpuqHU',
        preguntaTema: '¿Qué tema le interesa más?',
        temas: ['Cuerpo Humano', 'Ecosistemas', 'Sistema Solar', 'Todos'],
      },
      {
        id: 'lenguaje-7-9',
        nombre: 'Lenguaje',
        objetivo:
          'Profundizar en la lectura comprensiva e interpretación literaria creando representaciones gráficas coherentes con la psicología y rol de cada personaje.',
        proyectoCreador:
          'Ficha técnica de diseño de personajes con expresiones emocionales y Portada e ilustración central para un cuento clásico reescrito.',
        youtubeId: 'iZsDpJQ_zFo',
        preguntaTema: '¿Qué desea fortalecer?',
        temas: [
          'Comprensión Lectora',
          'Imaginación y Creación de Personajes',
          'Narrativa y Creación de Historias',
          'Todo el Programa',
        ],
      },
    ],
  },
  '10-12': {
    label: '10 a 12 años',
    preguntaPrograma: '¿Qué programa desea adquirir?',
    programas: [
      {
        id: 'diseno-10-12',
        nombre: 'Diseño y Pensamiento Visual',
        objetivo:
          'Dominar la geometría espacial, las proporciones a escala y la representación tridimensional mediante proyectos de diseño arquitectónico y maquetismo.',
        proyectoCreador:
          "Plano urbano en perspectiva con puntos de fuga y Maqueta arquitectónica a escala de una 'Ciudad Sostenible'.",
        youtubeId: 'IFdZGtQcjPw',
        preguntaTema: '¿Qué tema le interesa más?',
        temas: [
          'Perspectiva',
          'Proporción',
          'Diseño de Objetos',
          'Pensamiento Espacial',
          'Todo el Programa',
        ],
      },
      {
        id: 'ciencia-10-12',
        nombre: 'Ciencia y Exploración Visual',
        objetivo:
          'Investigar principios de micro-biología, comportamiento de la luz y problemáticas ambientales mediante la producción de series de grabado científico.',
        proyectoCreador:
          'Colección de estampas entomológicas/celulares en linograbado y Póster infográfico sobre la Física de la Luz y el Cambio Climático.',
        youtubeId: 'hHtKl2W5VPc',
        preguntaTema: '¿Qué tema desea aprender?',
        temas: ['Anatomía', 'Biodiversidad', 'Astronomía', 'Energía y Clima', 'Todo el Programa'],
      },
      {
        id: 'narrativa-10-12',
        nombre: 'Narrativa e Ilustración',
        objetivo:
          'Fomentar el pensamiento crítico, la capacidad sintética y la producción literario-gráfica mediante la edición completa de una novela gráfica corta o fanzine.',
        proyectoCreador:
          'Fanzine autogestionado de 4 a 8 páginas con guion adaptado, entintado a mano y maquetación lista para reproducción impresa.',
        youtubeId: '55dT5WvWyhI',
        preguntaTema: '¿Qué desea desarrollar?',
        temas: ['Comprensión lectora', 'Creación de Personajes', 'Cómic', 'Todo el Programa'],
      },
    ],
  },
};

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const JORNADAS = ['Mañana (9:00–11:00am)', 'Tarde (15:00–17:00pm)'];
const MODALIDADES = ['Presencial', 'Virtual'];
const OBJETIVOS_LOGRAR = [
  'Que mejore su creatividad',
  'Que disfrute aprender',
  'Que mejore su rendimiento escolar',
  'Que gane confianza',
  'Que aprenda una habilidad específica',
  'Que tenga una habilidad artística extracurricular',
];
const COMO_CONOCIO = ['Instagram', 'Recomendación', 'Pasé por el local', 'Otro'];

export const FormularioRefuerzoEscolar: React.FC = () => {
  const { config, registrarInscripcion } = useSiteData();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Paso 1: Representante y estudiante
  const [nombreRep, setNombreRep] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [parentesco, setParentesco] = useState('');
  const [nombreNino, setNombreNino] = useState('');
  const [fechaNac, setFechaNac] = useState('');

  // Paso 2: Edad -> Programa -> Tema (ramificado progresivo)
  const [ageGroup, setAgeGroup] = useState<AgeGroupId | null>(null);
  const [programaId, setProgramaId] = useState<string>('');
  const [temaElegido, setTemaElegido] = useState<string>('');
  const [mayorDificultad, setMayorDificultad] = useState<string>('Mantener la Atención');
  const [otraDificultad, setOtraDificultad] = useState('');

  // Paso 3: Horarios y modalidad
  const [dia, setDia] = useState('');
  const [jornada, setJornada] = useState('');
  const [modalidad, setModalidad] = useState('Presencial');

  // Paso 4: Conclusión
  const [queEspera, setQueEspera] = useState(OBJETIVOS_LOGRAR[0]);
  const [comoConocio, setComoConocio] = useState('Instagram');
  const [otroMedio, setOtroMedio] = useState('');
  const [infoImportante, setInfoImportante] = useState('');
  const [autorizaFotos, setAutorizaFotos] = useState<'Sí' | 'No'>('Sí');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedWaUrl, setSubmittedWaUrl] = useState<string | null>(null);

  const currentAgeConfig = ageGroup ? PROGRAMAS_POR_EDAD[ageGroup] : null;
  const currentPrograma = useMemo(
    () =>
      currentAgeConfig && programaId
        ? currentAgeConfig.programas.find((p) => p.id === programaId) || null
        : null,
    [currentAgeConfig, programaId]
  );

  const handleAgeChange = (nextAge: AgeGroupId) => {
    playBubblePop('soft');
    setAgeGroup(nextAge);
    setProgramaId('');
    setTemaElegido('');
  };

  const handleProgramaChange = (nextProgId: string) => {
    playBubblePop('soft');
    setProgramaId(nextProgId);
    setTemaElegido('');
  };

  const repListo = Boolean(nombreRep.trim() && telefono.trim());

  const validateStep1 = () => {
    if (!nombreRep.trim() || !telefono.trim() || !correo.trim() || !parentesco.trim() || !nombreNino.trim() || !fechaNac) {
      setErrorMsg('Por favor completa todos los campos obligatorios del representante y del estudiante.');
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const edadEstimada = fechaNac
      ? Math.max(4, new Date().getFullYear() - new Date(fechaNac).getFullYear())
      : null;

    const dificultadFinal =
      mayorDificultad === 'Otro' && otraDificultad.trim()
        ? `Otro: ${otraDificultad.trim()}`
        : mayorDificultad;

    const medioFinal =
      comoConocio === 'Otro' && otroMedio.trim()
        ? `Otro: ${otroMedio.trim()}`
        : comoConocio;

    const ageLabel = currentAgeConfig?.label || '4 a 12 años';
    const progName = currentPrograma?.nombre || 'Refuerzo Escolar';
    const tallerTitulo = `Refuerzo Escolar (${ageLabel}) — ${progName}`;

    const detalles = {
      tipo_formulario: 'refuerzo_escolar_arte',
      representante: nombreRep.trim(),
      parentesco: parentesco.trim(),
      fecha_nacimiento: fechaNac,
      rango_edad: ageLabel,
      programa: progName,
      tema_reforzar: temaElegido,
      mayor_dificultad: currentPrograma?.incluyeDificultad ? dificultadFinal : null,
      dia_preferido: dia,
      jornada,
      modalidad,
      objetivo_esperado: queEspera,
      como_conocio: medioFinal,
      informacion_importante: infoImportante.trim(),
      autoriza_fotos_videos: autorizaFotos,
    };

    try {
      await registrarInscripcion({
        taller_id: null,
        taller_titulo: tallerTitulo,
        nombre_estudiante: nombreNino.trim(),
        edad: edadEstimada,
        telefono: telefono.trim(),
        correo: correo.trim(),
        detalles_json: detalles,
      });

      const waMsg = `Hola Mediagua Studio, completé el formulario de *Refuerzo Escolar Mediante el Arte*:
• Representante: ${nombreRep.trim()} (${parentesco.trim()})
• Estudiante: ${nombreNino.trim()} (${ageLabel})
• Programa: ${progName} — Tema: ${temaElegido}
• Horario preferido: ${dia}, ${jornada} (${modalidad})
• Autoriza fotos/videos: ${autorizaFotos}

Quedo atento para validar la matrícula y enviar el comprobante de transferencia.`;

      setSubmittedWaUrl(buildWhatsAppUrl(config.whatsapp_numero, waMsg));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo registrar la inscripción.'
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
            ¡Solicitud de Refuerzo Escolar registrada!
          </h3>
        </div>
        <p style={{ color: 'var(--ink-secondary)', lineHeight: 1.7, fontSize: '0.94rem' }}>
          Hemos guardado la ficha de <strong>{nombreNino}</strong> para el programa{' '}
          <strong>{currentPrograma?.nombre || 'Refuerzo Escolar'}</strong> (
          {currentAgeConfig?.label || '4 a 12 años'}). Recuerda que el pago se realiza mediante{' '}
          <strong>transferencia bancaria previa</strong> y debes enviar el comprobante al WhatsApp
          de Mediagua Studio para validar la matrícula y reservar el cupo.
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
            Registrar otro estudiante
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
          <Sparkles size={15} /> Refuerzo Escolar Mediante el Arte (4–12 años)
        </strong>
        <p style={{ marginTop: '0.35rem' }}>
          Fortalece pensamiento lógico, lenguaje, matemáticas y ciencias mediante dibujo,
          ilustración y pintura. Clases de <strong>2 horas una vez por semana</strong>. Pago por
          transferencia bancaria previa (enviar voucher por WhatsApp para reservar cupo).
        </p>
      </div>

      {/* Stepper visual */}
      <div className="wizard-stepper" aria-label="Progreso del formulario">
        {[
          { n: 1, label: '1. Datos' },
          { n: 2, label: '2. Programa y Edad' },
          { n: 3, label: '3. Horario' },
          { n: 4, label: '4. Cierre' },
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

      {/* PASO 1: DATOS DEL REPRESENTANTE -> SE DESPLIEGAN DATOS DEL ESTUDIANTE */}
      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
            <div className="form-group">
              <label className="form-label">Nombre del Representante *</label>
              <input
                className="form-input"
                required
                value={nombreRep}
                onChange={(e) => setNombreRep(e.target.value)}
                placeholder="Nombre y apellido"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Número de Teléfono *</label>
              <input
                className="form-input"
                required
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="Ej. 098 456 2950"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Correo Electrónico *</label>
              <input
                type="email"
                className="form-input"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="correo@ejemplo.com"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Parentesco *</label>
              <input
                className="form-input"
                required
                value={parentesco}
                onChange={(e) => setParentesco(e.target.value)}
                placeholder="Madre, Padre, Tía, Tutor..."
              />
            </div>
          </div>

          {repListo && (
            <div
              className="wizard-progressive-block"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '0.9rem',
                paddingTop: '0.85rem',
                borderTop: '1px solid rgba(245, 242, 235, 0.1)',
              }}
            >
              <div className="form-group">
                <label className="form-label">Nombre del Niñ@ *</label>
                <input
                  className="form-input"
                  required
                  value={nombreNino}
                  onChange={(e) => setNombreNino(e.target.value)}
                  placeholder="Nombre del estudiante"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Fecha de Nacimiento del Niñ@ *</label>
                <input
                  type="date"
                  className="form-input"
                  required
                  value={fechaNac}
                  onChange={(e) => setFechaNac(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* PASO 2: GRUPO DE EDAD -> PROGRAMA -> OBJETIVO + PROYECTO + VIDEO + TEMA */}
      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
              ¿Qué edad tiene su hijo(a)? *
            </label>
            <div className="radio-chip-grid">
              {(['4-6', '7-9', '10-12'] as AgeGroupId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`radio-chip ${ageGroup === id ? 'active' : ''}`}
                  onClick={() => handleAgeChange(id)}
                >
                  {PROGRAMAS_POR_EDAD[id].label}
                </button>
              ))}
            </div>
          </div>

          {currentAgeConfig && (
            <div className="wizard-progressive-block">
              <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
                {currentAgeConfig.preguntaPrograma} *
              </label>
              <div className="radio-chip-grid">
                {currentAgeConfig.programas.map((prog) => (
                  <button
                    key={prog.id}
                    type="button"
                    className={`radio-chip ${currentPrograma?.id === prog.id ? 'active' : ''}`}
                    onClick={() => handleProgramaChange(prog.id)}
                  >
                    {prog.nombre}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Ficha pedagógica dinámica + video YouTube del programa seleccionado */}
          {currentAgeConfig && currentPrograma && (
            <div className="wizard-progressive-block" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="programa-card-preview">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <span className="eyebrow">
                    {currentPrograma.nombre} · {currentAgeConfig.label}
                  </span>
                  <div>
                    <div style={{ fontSize: '0.78rem', color: '#9be8e0', fontWeight: 600 }}>
                      Objetivo Pedagógico
                    </div>
                    <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                      {currentPrograma.objetivo}
                    </p>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.78rem', color: '#9be8e0', fontWeight: 600 }}>
                      Posible Proyecto Creador
                    </div>
                    <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                      {currentPrograma.proyectoCreador}
                    </p>
                  </div>
                </div>

                <iframe
                  className="programa-video-frame"
                  src={`https://www.youtube.com/embed/${currentPrograma.youtubeId}`}
                  title={`Video de referencia — ${currentPrograma.nombre}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>

              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
                  {currentPrograma.preguntaTema} *
                </label>
                <div className="radio-chip-grid">
                  {currentPrograma.temas.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`radio-chip ${temaElegido === t ? 'active' : ''}`}
                      onClick={() => {
                        playBubblePop('soft');
                        setTemaElegido(t);
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {temaElegido && currentPrograma.incluyeDificultad && (
                <div className="wizard-progressive-block">
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
                    ¿Cuál considera que es la mayor dificultad de su hijo(a)? *
                  </label>
                  <div className="radio-chip-grid">
                    {['Mantener la Atención', 'Resolver Problemas', 'Concentrarse', 'Otro'].map(
                      (opt) => (
                        <button
                          key={opt}
                          type="button"
                          className={`radio-chip ${mayorDificultad === opt ? 'active' : ''}`}
                          onClick={() => {
                            playBubblePop('soft');
                            setMayorDificultad(opt);
                          }}
                        >
                          {opt}
                        </button>
                      )
                    )}
                  </div>
                  {mayorDificultad === 'Otro' && (
                    <input
                      className="form-input"
                      style={{ marginTop: '0.6rem' }}
                      placeholder="Especifique cuál dificultad..."
                      value={otraDificultad}
                      onChange={(e) => setOtraDificultad(e.target.value)}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* PASO 3: HORARIOS Y MODALIDAD */}
      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
            Las clases duran <strong>2 horas</strong> y se realizan <strong>una vez por semana</strong>.
            En caso de existir choques de horarios para organizar los grupos, nos pondremos en
            contacto contigo para confirmar el horario definitivo.
          </p>

          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
              ¿Qué día le interesa? *
            </label>
            <div className="radio-chip-grid">
              {DIAS.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`radio-chip ${dia === d ? 'active' : ''}`}
                  onClick={() => {
                    playBubblePop('soft');
                    setDia(d);
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {dia && (
            <div
              className="wizard-progressive-block"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}
            >
              <div>
                <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
                  Jornada *
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {JORNADAS.map((j) => (
                    <button
                      key={j}
                      type="button"
                      className={`radio-chip ${jornada === j ? 'active' : ''}`}
                      onClick={() => {
                        playBubblePop('soft');
                        setJornada(j);
                      }}
                    >
                      {j}
                    </button>
                  ))}
                </div>
              </div>

              {jornada && (
                <div className="wizard-progressive-block">
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
                    Modalidad *
                  </label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {MODALIDADES.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`radio-chip ${modalidad === m ? 'active' : ''}`}
                        onClick={() => {
                          playBubblePop('soft');
                          setModalidad(m);
                        }}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* PASO 4: CONCLUSIÓN Y AUTORIZACIÓN */}
      {step === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
              ¿Qué espera lograr con este programa?
            </label>
            <div className="radio-chip-grid">
              {OBJETIVOS_LOGRAR.map((obj) => (
                <button
                  key={obj}
                  type="button"
                  className={`radio-chip ${queEspera === obj ? 'active' : ''}`}
                  onClick={() => setQueEspera(obj)}
                >
                  {obj}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
              ¿Cómo conoció Mediagua Studio? *
            </label>
            <div className="radio-chip-grid">
              {COMO_CONOCIO.map((m) => (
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
                style={{ marginTop: '0.6rem' }}
                placeholder="¿Cómo nos conociste?"
                value={otroMedio}
                onChange={(e) => setOtroMedio(e.target.value)}
              />
            )}
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">
              ¿Hay alguna información importante sobre su hijo(a) que debamos conocer?
            </label>
            <textarea
              rows={3}
              className="form-textarea"
              value={infoImportante}
              onChange={(e) => setInfoImportante(e.target.value)}
              placeholder="Alergias, estilo de aprendizaje, intereses particulares..."
            />
          </div>

          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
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

      {errorMsg && (
        <p style={{ color: '#f87171', fontSize: '0.86rem' }}>{errorMsg}</p>
      )}

      {/* Botones de navegación del wizard */}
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
              if (step === 2 && (!ageGroup || !programaId || !temaElegido)) {
                setErrorMsg('Selecciona la edad, el programa y el tema a reforzar para continuar.');
                return;
              }
              if (step === 3 && (!dia || !jornada)) {
                setErrorMsg('Selecciona el día y la jornada preferida para continuar.');
                return;
              }
              setErrorMsg(null);
              playBubblePop('soft');
              setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
            }}
          >
            Siguiente <ArrowRight size={16} />
          </button>
        ) : (
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Guardando inscripción...' : 'Enviar inscripción de Refuerzo Escolar'}
          </button>
        )}
      </div>
    </form>
  );
};
