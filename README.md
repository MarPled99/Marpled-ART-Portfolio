# MarPled (Mar Pled Arte) + Mediagua Studio

Aplicación web editorial y portafolio artístico unificado de **Marco Pilaguano (MarPled)** integrado con **Mediagua Studio** (Sur de Quito, Ecuador), conectada a **Supabase** (base de datos, autenticación y almacenamiento de imágenes).

## Características principales
- **Portada 3D en Espiral Infinita (`#helix`)** construida con **GSAP + ScrollTrigger**, `requestAnimationFrame`, aritmética modular sin saltos e `IntersectionObserver` para pausar el renderizado fuera del viewport.
- **Header flotante** con el orden exacto de navegación, menú hamburguesa móvil, reproductor **`MÚSICA` ON/OFF** en bucle y panel **`Hablemos`** (WhatsApp, Correo, Instagram y TikTok).
- **Catálogo de Obras Disponibles** (*Dibujo*, *Pintura*, *Grabado*) con ficha técnica museística, precios en **USD**, control de cantidad (`- 1 +`) para ediciones seriadas y flujo de reserva en Supabase (`estado_pedido = 'pendiente'`) con redirección personalizada a WhatsApp.
- **Proyectos** (*Quito Quimera*, *Simón Buholívar*, *Cascada de Ideas*), **Servicios** (*Murales*, *Retratos*, *Tatuajes personalizados*, *Digitalización de cintas VHS*), **Biografía** y **Mediagua Studio** (Cursos, Inscripciones y acceso directo a **DRIVE – Material PDF about ART**).
- **Panel `/admin` protegido con Supabase Auth** con subida directa a **Supabase Storage (`portfolio-media`)**, selector de rutas locales `/assets/...`, vista previa en vivo y botón **"Confirmar venta"** para descontar stock y marcar obras vendidas automáticamente.

---

## Cómo ejecutar el proyecto localmente

1. **Instala Node.js (LTS)** si aún no está instalado en tu equipo: https://nodejs.org/
2. Abre una terminal en `c:\Users\LENOVO\Documents\marpled-web` y ejecuta:
   ```powershell
   npm install
   npm run dev
   ```
3. Abre la dirección local que muestre Vite (por defecto `http://localhost:5173`).

> **Modo Demo automático:** Incluso antes de configurar Supabase, el sitio carga todas las imágenes reales sincronizadas en `public/assets/` y permite probar la espiral 3D, el catálogo, los pedidos, las inscripciones y el panel `/admin`.

---

## Cómo conectar con Supabase

1. Crea un proyecto gratuito en https://supabase.com.
2. En el **SQL Editor** de Supabase:
   - Ejecuta primero el contenido completo de `supabase/schema.sql` (crea las 7 tablas, políticas RLS, bucket público `portfolio-media` y la función `confirmar_venta_obra`).
   - Luego ejecuta `supabase/seed.sql` (puebla todas tus obras, proyectos, servicios, talleres y configuración inicial).
3. En **Authentication -> Users**, crea tu usuario administrador (correo y contraseña) para ingresar a `/admin`.
4. Copia `.env.example` como `.env` y pega tu `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
5. Reinicia `npm run dev`.

## Cómo agregar tus pistas de audio
Coloca tus archivos `.mp3` dentro de `public/assets/audio/` y agrega sus rutas (por ejemplo `/assets/audio/pista-01.mp3`) desde `/admin` -> **Configuración & Audio**.
