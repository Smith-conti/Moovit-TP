# Estado de implementación

Entrega inicial del 20 de noviembre de 2026 (America/Lima).

## Implementado

- Next.js App Router, TypeScript estricto, Tailwind y configuración de shadcn/ui.
- Interfaz responsive en español, navegación y estados sin configuración o con error.
- Cliente Supabase de servidor con credenciales públicas y cookies de sesión.
- Migración transaccional: PostGIS, diez tablas, claves, índices, restricciones y RLS.
- Seed idempotente: 3 líneas, 12 paradas, 6 recorridos, 192 salidas y una alerta sintética.
- Catálogos, detalle de línea por sentido, mapa Leaflet cargado sin SSR y endpoints públicos.
- Motor de planificación con horarios diarios, esperas, transbordos y sentido de circulación.
- Comprobación de usuario y rol en el acceso a la página administrativa.
- Registro e inicio/cierre de sesión por correo, callback de confirmación y renovación de cookies HttpOnly (Secure en producción).
- Favoritos desde los catálogos y lista personal con eliminación.
- CRUD administrativo de líneas, paradas, recorridos, horarios y alertas; edición completa de secuencias mediante una nueva función SQL transaccional.
- Catálogo actualizado con 12 lugares reales de Cusco y 24 segmentos de calle OSRM/OSM para seis sentidos; los nuevos lugares y el viaje conectado se verificaron en Supabase.
- RF-01 a RF-05 implementados para la demo sin modificar el informe: alternativas, indicaciones, seguimiento GPS y simulación, cercanía, horarios por parada, búsqueda/mapa de líneas y alertas de favoritos. Ver [rf01-rf05.md](rf01-rf05.md).

## Verificaciones ejecutadas

| Comando | Resultado |
| --- | --- |
| `npm install --no-fund --no-audit` | Dependencias instaladas y lockfile generado. El primer intento falló por DNS; el reintento con acceso de red terminó correctamente. |
| `node scripts/generate-seed.mjs` | SQL generado con los conteos esperados. |
| `npm run typecheck` | Correcto. |
| `npm run lint` | Correcto, sin advertencias. |
| `npm test` | 53 pruebas correctas; 4 de integración omitidas por falta de cuentas dedicadas. |
| `npm run build` | Compilación de producción correcta. |
| `$env:PLAYWRIGHT_CHANNEL='msedge'; npm run test:e2e` | 4 pruebas correctas: navegación, móvil, acceso/registro y protección de endpoints sin configuración. |
| `$env:PLAYWRIGHT_CHANNEL='msedge'; npm run test:connected` | 3 pruebas correctas contra Supabase: llegadas/alertas y horarios, catálogo y protección anónima, y viaje por calles con transbordo. |
| `$env:PLAYWRIGHT_CHANNEL='msedge'; npm.cmd run test:places` | 8 escenarios correctos: geometrías, alternativas e indicaciones, GPS y limpieza, fallo de proveedor, cercanía y rechazo de ubicación, líneas/sentidos/horarios, favoritos y avisos. Se utilizan usuarios y servicios simulados aislados. |

Las capturas se generan en `test-results/`, directorio excluido del control de versiones. Los E2E generales utilizan variables Supabase vacías; la suite `test:connected` comprueba la red configurada en `.env` sin realizar escrituras ni crear cuentas. Las pruebas locales de autenticación y autorización simulan Supabase y no certifican el comportamiento real de RLS.

## Pendiente

- Completar la verificación de restricciones y políticas RLS con dos usuarios y un administrador. La conexión y la lectura pública ya se comprobaron; esto no equivale a una auditoría completa de RLS.
- Aplicar `202611200002_admin_sequences.sql` y configurar los callbacks de Supabase Auth; verificar sesiones y CRUD con cuentas de prueba según [fase-6.md](fase-6.md).
- Completar las pruebas de integración de seguridad en PostgreSQL con usuarios y roles (fase 7). Las alertas públicas y de favoritos ya están implementadas.
- Verificar el recorrido completo con la base conectada y desplegar en Vercel (fase 8).

## Verificación con Supabase conectado

Después de que el usuario aplicó la migración y el seed, se confirmó mediante la API pública: 3 líneas, 12 paradas, 6 recorridos, 30 registros de secuencia, 192 salidas diarias y una alerta.

La comprobación inicial con los datos antiguos devolvía 24 minutos en el viaje directo y 48 minutos al antiguo punto Terminal. Tras actualizar los lugares se verificó en navegador Mercado de San Pedro → Terminal Terrestre de Cusco a las 08:00: 54 minutos con un transbordo y geometrías por calles. La función `is_admin()` devuelve `false` para el cliente anónimo.

No se ha creado repositorio Git ni se ha publicado la aplicación. Las credenciales de conexión permanecen en `.env`, excluido mediante `.gitignore`.
