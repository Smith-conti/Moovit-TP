# Cusco Conecta

Prototipo independiente de transporte público para Cusco. Origen y destino utilizan **lugares reales de la ciudad**, con nombres y coordenadas de OpenStreetMap. Los servicios, conexiones y horarios siguen siendo simulados; no representan operadores verificados. Las llegadas distinguen información programada, simulada y observaciones vigentes si existen; esta entrega no conecta por sí sola a un proveedor de tiempo real.

## Ejecutar

Requisitos: Node.js 20.9 o superior, npm y un proyecto Supabase con PostGIS. La base de Next.js sigue la [instalación oficial](https://nextjs.org/docs/app/getting-started/installation).

```powershell
npm.cmd install
Copy-Item .env.example .env.local
# Completar las dos variables públicas con los valores del proyecto Supabase.
npm.cmd run dev
```

Abrir http://localhost:3000. Sin variables de entorno se muestra una guía de configuración; no se utiliza una base alternativa local. Reiniciar el servidor tras cambiar las variables.

Si ya tienes `.env` configurado, no hace falta crear `.env.local`. La guía para probar RF-01 a RF-05, sin modificar el informe académico, está en [rf01-rf05.md](docs/rf01-rf05.md).

## Base de datos

En el SQL Editor de un **proyecto Supabase nuevo**:

1. Ejecutar `supabase/migrations/202611200001_initial.sql` una sola vez. Habilita PostGIS, crea tablas, restricciones, índices y RLS dentro de una transacción. Si PostGIS no puede habilitarse, resolverlo antes de continuar.
2. Ejecutar `supabase/migrations/202611200002_admin_sequences.sql` para habilitar la edición atómica de secuencias.
3. Ejecutar `supabase/migrations/202611200003_cusco_places.sql`. Si ya había datos, actualiza nombres y coordenadas de los registros semilla manteniendo UUID y favoritos; si la base aún está vacía, no cambia filas.
4. Ejecutar `supabase/seed.sql` para una instalación nueva. No es necesario repetir el seed en una instalación existente: para actualizar lugares basta la migración 003.
5. Consultar las tablas `lines`, `stops`, `routes`, `route_stops` y `schedules` para confirmar su carga.

No aplicar las migraciones a una base existente sin revisarlas. Las futuras modificaciones deben ser migraciones nuevas. También se pueden aplicar con Supabase CLI a un proyecto enlazado; no incluir contraseñas en comandos versionados.

Para asignar el primer administrador, crear primero su usuario mediante Supabase Auth y ejecutar en el SQL Editor, reemplazando el UUID:

```sql
insert into public.admin_users(user_id) values ('UUID-DEL-USUARIO') on conflict do nothing;
```

No existe endpoint público para asignar administradores. `admin_users` no concede acceso a `anon` ni `authenticated`; `is_admin()` consulta esa tabla con privilegios limitados y `search_path` fijo. Los favoritos y perfiles solo son accesibles por su propietario. La red es de lectura pública y escritura administrativa. Ninguna clave privilegiada es necesaria para servir el catálogo.

## Datos y planificación

El seed contiene 3 conexiones de prueba, 12 lugares reales, 6 recorridos (ida y regreso), 192 salidas diarias entre 06:00 y 21:30 y una alerta informativa simulada. Los lugares incluyen Mercado de San Pedro, Plaza de Armas, Qorikancha, UNSAAC y Terminal Terrestre de Cusco. Las coordenadas son puntos o centros cartográficos de estos lugares, no paraderos oficiales verificados. Cada tramo del horario simulado dura 6 minutos. Generar nuevamente el SQL con `node scripts/generate-seed.mjs`.

Ejemplos: Mercado de San Pedro → Plaza Limacpampa Grande es directo (24 min); Mercado de San Pedro → Terminal Terrestre de Cusco requiere un transbordo (54 min). Probar a las 08:00, hora de Lima. Las salidas se repiten todos los días, sin feriados. La búsqueda solo contempla la fecha seleccionada y exige 5 minutos para un transbordo en el mismo punto.

El mapa utiliza geometrías por calles calculadas con OSRM sobre OpenStreetMap y guardadas en el proyecto, distintas para ida y regreso. Cada tramo del viaje tiene su color y la vista se ajusta automáticamente. Nunca se sustituye una geometría ausente por una recta: si un administrador cambia puntos u orden, el itinerario se conserva y se informa que falta el trazado. Detalles, fuentes, actualización y licencia en [datos-cusco.md](docs/datos-cusco.md).

El algoritmo independiente consulta servicios que pueden abordarse y minimiza la llegada. No inventa conexiones y evita repetir paradas. Está limitado a una red pequeña de demostración; no cargar redes metropolitanas grandes sin revisar complejidad y paginación del repositorio.

## Arquitectura y estado

- `src/app`: páginas y Route Handlers; configuración, navegación y errores en español.
- `src/features`: repositorio Supabase y formulario del planificador.
- `src/domain`: entidades y búsqueda de itinerarios, sin acceso a infraestructura.
- `src/components`: mapa Leaflet con carga dinámica y botón compatible con la configuración de shadcn/ui.
- `supabase`: migración y seed reproducible.

RF-01 a RF-05 implementados para la red de prueba: alternativas de viaje, instrucciones y acompañamiento, paradas cercanas con permiso, próximas llegadas y horarios por parada, detalle de líneas y cambios de servicio asociados a favoritos. Estas funciones utilizan las tablas existentes y no añaden una migración nueva. La lectura conectada de la red, llegadas y alertas se verificó contra Supabase. La verificación real de RLS y CRUD administrativo con cuentas dedicadas sigue pendiente; consulta [la guía de fase 6](docs/fase-6.md).

## API

- `GET /api/lines` y `/api/stops`: `page` (1 por defecto), `limit` (20 por defecto, máximo 100), `q` opcional. Respuesta `{data,page,limit,total}`.
- `GET /api/lines/{id}` y `/api/stops/{id}`: UUID válido; respuesta `{data}`; 404 si no existe.
- `POST /api/planner`: JSON `{origin:UUID,destination:UUID,departure:"2026-11-20T08:00"}`. La hora se interpreta en `America/Lima`. Respuesta `{journey,journeys,date,timeZone,isDemo}`; hasta tres alternativas distintas. `journey` es null si no hay servicio; incluye tramos, segundos desde medianoche, duración con esperas y transbordos si existe.
- `GET /api/service`: `{arrivals,alerts,updatedAt}` con observaciones y alertas vigentes. Actualización de las pantallas cada 30 segundos; nunca se muestran observaciones vencidas como tiempo real. Ante errores se mantienen horarios programados y se informa la limitación.
- Errores: `{error:string}`; 400 para entradas inválidas, 404 para registros inexistentes, 503 para configuración o datos no disponibles. No se almacenan las consultas ni posiciones de usuarios.

## Comprobaciones

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run test:connected
npm run test:places
```

Si Edge ya está instalado en Windows, se puede evitar descargar Chromium: `$env:PLAYWRIGHT_CHANNEL='msedge'; npm run test:e2e`.

Los E2E verifican el estado sin configuración, registro y acceso, diseño móvil y protección de endpoints. `test:connected` utiliza `.env`; la prueba del nuevo itinerario requiere la migración 003 y se omite explícitamente si faltan los lugares nuevos. `test:places` prueba la interfaz completa con una copia local de los datos de referencia, sin escribir en Supabase y en un servidor separado del desarrollo. Las pruebas unitarias cubren rutas, geometrías parciales, invalidación de trazados al editar coordenadas u orden, validación administrativa, autenticación simulada, aislamiento de propietario en handlers y propagación de cookies. La suite opcional de integración con cuentas dedicadas está automatizada, pero **no se ha ejecutado**: requiere el proyecto y las cuentas de prueba descritos en [fase 6](docs/fase-6.md).

## Despliegue previsto en Vercel

Importar el repositorio como proyecto Next.js y definir `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Aplicar primero las tres migraciones y seed en Supabase. No subir `.env` ni `.env.local`. Configurar Site URL y redirects de localhost y producción en Supabase Auth según la guía de fase 6. No se ha creado repositorio Git, proyecto Vercel ni despliegue desde esta sesión.

El mapa usa teselas estándar de OpenStreetMap con atribución, sin descargas masivas, precarga ni modo offline. Su disponibilidad no está garantizada; revisar su [política de uso](https://operations.osmfoundation.org/policies/tiles/) y contratar un proveedor apropiado antes de aumentar tráfico. Los planes gratuitos de hosting y base de datos tienen límites que deben comprobarse antes del despliegue.
