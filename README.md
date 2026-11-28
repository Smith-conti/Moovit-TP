# Cusco Conecta

Aplicación independiente de transporte público para Cusco con **10 líneas y 20 recorridos completos** obtenidos de fuentes públicas. El planificador calcula viajes directos y con transbordos, con tiempos estimados explícitos. La red pública, el catálogo, las paradas y los favoritos locales funcionan sin configurar Supabase. El mapa dibuja el tramo seleccionado con trazados colaborativos referenciales, colores por línea y marcadores de origen, destino y transbordo. No ofrece seguimiento de buses en vivo. Fuentes, hipótesis de tiempos y limitaciones en [datos-cusco.md](docs/datos-cusco.md).

## Ejecutar

El acceso de desarrollo por red local `http://192.168.0.218:3000/` está declarado en `allowedDevOrigins` de `next.config.ts`. Next.js 16 bloqueaba sus archivos JavaScript con 403, dejando la página en «Cargando mapa…». Si cambia la IP del equipo, actualiza ese hostname concreto; no se permiten orígenes arbitrarios. Esta configuración solo aplica al servidor de desarrollo.

Para usar el catálogo y planificador públicos basta `npm install` y `npm run dev`; Supabase es opcional para cuentas y servicios administrados. Producción: `npm run build` y `npm start`. La compilación utiliza Webpack, compatible con esta versión de Next.js, porque Turbopack falla al iniciar el proceso de CSS en este entorno de Windows.

Requisitos: Node.js 20.9 o superior y npm. Supabase con PostGIS es opcional para cuentas y administración.

```powershell
npm.cmd install
npm.cmd run dev
```

Abrir [localhost:3000](http://localhost:3000). El catálogo público, el planificador y los favoritos del navegador funcionan sin variables de entorno.

Para habilitar cuentas y administración, copiar `.env.example` a `.env.local`, completar las dos variables públicas de Supabase y preparar la base de datos según la sección siguiente. Reiniciar el servidor tras cambiar las variables. No incluir claves privilegiadas en variables `NEXT_PUBLIC_*`.

Si ya tienes `.env` configurado, no hace falta crear `.env.local`. La guía para probar RF-01 a RF-05, sin modificar el informe académico, está en [rf01-rf05.md](docs/rf01-rf05.md).

### Precarga del login para pruebas

Para completar correo y contraseña de una cuenta de prueba existente, configura `PRESENTATION_LOGIN_ENABLED=true`, `PRESENTATION_LOGIN_EMAIL` y `PRESENTATION_LOGIN_PASSWORD` en tu `.env` local. No se crea una cuenta ni se inicia sesión automáticamente; el formulario sigue siendo editable. Los campos de registro permanecen vacíos.

La precarga requiere activación explícita y un host permitido en `PRESENTATION_LOGIN_HOSTS`. En desarrollo se admiten por defecto localhost, loopback y `192.168.0.218`; en producción es obligatorio configurar los dominios exactos. Utiliza una cuenta dedicada a pruebas: estas credenciales se entregan a quienes abran el formulario del login en ese dominio, aunque las variables no tengan prefijo `NEXT_PUBLIC_`. No se versionan en Git.

En Vercel, configura estas variables en **Settings → Environment Variables**, seleccionando el entorno Production:

```dotenv
PRESENTATION_LOGIN_ENABLED=true
PRESENTATION_LOGIN_EMAIL=correo-de-la-cuenta-de-pruebas
PRESENTATION_LOGIN_PASSWORD=contraseña-de-la-cuenta-de-pruebas
PRESENTATION_LOGIN_HOSTS=tu-proyecto.vercel.app
```

El dominio debe ir sin `https://`, puerto ni ruta; separa varios dominios con comas. Deja `PRESENTATION_LOGIN_USERNAME` vacío para mostrar el correo. Después publica el código actualizado y crea un nuevo despliegue para que se apliquen las variables. El `.env` local no se sube a Vercel.

`PRESENTATION_LOGIN_USERNAME` permite mostrar un alias como `Demo` en lugar del correo. Al acceder, se envía el correo configurado en `PRESENTATION_LOGIN_EMAIL` al servicio de autenticación. La cuenta debe existir y tener la contraseña configurada; la precarga no la crea.

El favicon de pestaña y accesos directos se genera desde `src/app/icon.svg`: `node scripts/build-pwa-icons.mjs`. Incluye imágenes de 16, 32 y 48 píxeles en `src/app/favicon.ico`, además de los iconos PWA.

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

El catálogo de `/lineas` enlaza al mapa de cada operador. Al abrir una línea por código o identificador se dibujan ambos sentidos: **azul para bajada y rojo para subida**, conservando el destino publicado junto a cada rótulo. El selector permite ver ambos o uno solo; las paradas se listan por sentido y al pulsarlas se enfoca su punto referencial. Los mapas de línea no presentan los dos sentidos como si fueran un viaje con transbordo.

En `/paradas`, cada nombre aparece una sola vez. Al seleccionarlo se muestran sus puntos referenciales por línea, sentido y posición; «Punto por línea y sentido» permite enfocar uno. Estos puntos se calculan sobre los trazados publicados y no sustituyen las coordenadas de embarque verificadas. La proximidad usa esos puntos como estimación, y las líneas/horarios se agregan por el nombre elegido o se restringen al punto seleccionado. Una búsqueda sin resultados no conserva marcadores de la selección anterior.

Si la cartografía falla o tarda más de ocho segundos, el mapa cambia automáticamente de OpenStreetMap al servidor alternativo de OSM France. Si ambos fallan, ofrece «Reintentar mapa» y conserva el itinerario. La carga comprueba las imágenes reales para evitar un aviso «Cargando» permanente con imágenes ya descargadas. Para diagnosticar el servidor activo: `node scripts/diagnose-map.mjs` (requiere Edge y el servidor en localhost:3000; acepta `MAP_DIAGNOSIS_URL` para otra dirección).

Origen y destino muestran nombres de paraderos, sin empresa ni sentido. Elegir cualquiera de los dos filtra el otro por conexión dirigida, separando «Viaje directo» y «Con transbordo» (hasta dos cambios de bus). Los nombres repetidos se agrupan para buscar sus alternativas de salida y llegada; esta agrupación no crea transbordos entre paradas distintas. Se puede vaciar cada campo o pulsar «Limpiar selección» para cambiar de trayecto. El filtro no depende de la hora: «Buscar viaje» comprueba el servicio para la fecha y hora elegidas e informa cuando existe conexión pero no servicio en ese horario. Las líneas y rutas aparecen en los resultados. Cambiar un paradero o la fecha descarta los resultados anteriores.

Después de calcular un viaje, el panel «Acompaña tu viaje» muestra destino, progreso y paraderos restantes. Permite elegir avisos con una anticipación de 1–3 paradas (dos por defecto), probarlos y habilitar notificaciones del navegador. Los avisos de descenso, transbordo y llegada aparecen en un modal.

«Simular recorrido» avanza por paraderos cada tres segundos después de confirmar el abordaje, con pausa y reanudación. La simulación se detiene mientras se lee un aviso y para confirmar el siguiente abordaje. «Seguir recorrido manualmente» permite confirmar cada parada. Cuando hay una animación del vehículo en el mapa, su final también activa el modal de llegada, incluido después de reiniciarla. Las simulaciones no representan buses en vivo. Mantén la aplicación abierta: no hay push en segundo plano ni detección GPS en la red pública sin coordenadas verificadas.

## Aplicación instalable (PWA)

El botón **«Instalar aplicación»**, ubicado en el pie de página, abre la instalación nativa cuando el navegador la permite o muestra instrucciones. En iPhone se instala desde Safari mediante Compartir → Añadir a pantalla de inicio. La aplicación se abre en una ventana independiente desde `/direcciones`.

Para instalarla desde un celular se necesita una dirección **HTTPS con certificado válido**. La dirección LAN `http://192.168.0.218:3000` sirve para consultar el sistema, pero no habilita la PWA completa. `localhost` permite pruebas locales sin HTTPS.

```powershell
npm.cmd run build
npm.cmd start
```

El service worker se registra en producción. En desarrollo se puede habilitar explícitamente con `$env:NEXT_PUBLIC_ENABLE_PWA='1'` antes de iniciar el servidor. Al perder conexión muestra una pantalla de respaldo; buscar rutas, cargar mapas y acceder a cuentas siguen requiriendo internet. Solo se almacenan esa pantalla y los iconos, sin guardar respuestas de APIs, páginas de cuentas ni mapas.

Detalles de instalación, iconos y pruebas en [pwa.md](docs/pwa.md).

La red principal se construye desde `src/data/cusco-route-sequences.json`, importado con `scripts/import-cusco-routes.py` (Python y pdfplumber). Los PDF fuente se conservan en `data/cusco-route-sources/`. Se verifican los conteos de paradas de ambos sentidos de las diez líneas. No hace falta aplicar una migración para consultar esta red. Los tiempos por tramo se estiman distribuyendo la duración total publicada; cada abordaje supone cinco minutos de espera y cada transbordo reserva cinco minutos adicionales. El cálculo está limitado a dos transbordos. Las paradas sin coordenadas permanecen consultables sin asignarles posiciones ficticias. Los favoritos de estas líneas se guardan en el navegador.

Para verificar el flujo actual: `npm run test:routes` (en Windows puede usarse `$env:PLAYWRIGHT_CHANNEL='msedge'`). Comprueba los veinte sentidos por API, navegación, favoritos y diseño móvil sin Supabase. Las pruebas de `tests/places` corresponden a los escenarios históricos D1/D2/D3 y requieren actualizarse para la red actual.

### Seed histórico de demostración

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
npm exec playwright install chromium
npm run test:routes
npm exec playwright test -- --config playwright.pwa.config.ts
```

Si Edge ya está instalado en Windows, se puede evitar descargar Chromium: `$env:PLAYWRIGHT_CHANNEL='msedge'` antes de ejecutar las pruebas de navegador.

`test:routes` comprueba la red actual, los mapas, filtros, favoritos, avisos y presentación en móvil. La configuración PWA comprueba manifiesto, iconos, instalación, ayuda de iPhone y recuperación de conexión. Ambas usan un servidor aislado y `.next-qa`; ejecutarlas por separado. Para probar la PWA contra producción: compilar primero con `$env:CUSCO_QA='1'; npm run build` y después ejecutar su configuración con `$env:PWA_PRODUCTION='1'`.

Los E2E verifican el estado sin configuración, registro y acceso, diseño móvil y protección de endpoints. `test:connected` utiliza `.env`; la prueba del nuevo itinerario requiere la migración 003 y se omite explícitamente si faltan los lugares nuevos. `test:places` prueba la interfaz completa con una copia local de los datos de referencia, sin escribir en Supabase y en un servidor separado del desarrollo. Las pruebas unitarias cubren rutas, geometrías parciales, invalidación de trazados al editar coordenadas u orden, validación administrativa, autenticación simulada, aislamiento de propietario en handlers y propagación de cookies. La suite opcional de integración con cuentas dedicadas está automatizada, pero **no se ha ejecutado**: requiere el proyecto y las cuentas de prueba descritos en [fase 6](docs/fase-6.md).

## Despliegue previsto en Vercel

Importar el repositorio como proyecto Next.js y publicar con HTTPS para habilitar la PWA. Si se necesitan cuentas y administración, definir `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, preparar Supabase y configurar Site URL y redirects según la guía de fase 6. El catálogo público no necesita estas variables. No subir `.env` ni `.env.local`.

El mapa usa teselas estándar de OpenStreetMap con atribución, sin descargas masivas, precarga ni modo offline. Su disponibilidad no está garantizada; revisar su [política de uso](https://operations.osmfoundation.org/policies/tiles/) y contratar un proveedor apropiado antes de aumentar tráfico. Los planes gratuitos de hosting y base de datos tienen límites que deben comprobarse antes del despliegue.
