# Fase 6: cuentas, favoritos y administración

## Configuración necesaria

Las tablas de la migración inicial siguen siendo válidas. Ejecuta **solo la nueva migración** `supabase/migrations/202611200002_admin_sequences.sql` en el SQL Editor de Supabase. No repitas la migración inicial. La nueva función guarda una secuencia completa en una transacción, bajo RLS y únicamente para administradores.

En Supabase Auth:

1. Habilita el proveedor Email con contraseña y la confirmación de correo para registros públicos.
2. Configura Site URL con la dirección de la aplicación (en desarrollo, `http://localhost:3000`).
3. Añade `http://localhost:3000/auth/callback` y el callback del dominio de producción a Redirect URLs.
4. El enlace de confirmación estándar funciona mediante PKCE en el navegador que inició el registro. Para confirmar desde otro dispositivo, configura la plantilla Confirm signup con `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email` y establece correctamente Site URL para cada entorno.
5. Para un administrador, crea o registra una cuenta confirmada y asigna su UUID desde el SQL Editor:

```sql
insert into public.admin_users(user_id) values ('UUID-DEL-USUARIO') on conflict do nothing;
```

La aplicación nunca acepta un rol administrativo en el registro ni en los formularios. No hace falta una clave `service_role` en `.env`.

La integración de cookies sigue el [flujo SSR oficial de Supabase](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs). `src/proxy.ts` renueva las sesiones y propaga las cookies; cada operación privada vuelve a comprobar al usuario en servidor mediante `getUser()`. Las respuestas de sesión no se almacenan en cachés compartidas.

## Uso

- `/login`: inicio de sesión o registro por correo y contraseña. El registro informa cuándo requiere confirmar el correo.
- `/lineas` y `/paradas`: guardar o quitar favoritos. Sin sesión, se dirige a `/login`.
- `/favoritos`: lista personal, enlaces a líneas, eliminación y cierre de sesión. Solo se solicitan registros del usuario verificado; RLS refuerza el aislamiento.
- `/admin`: visible solo para administradores. El enlace aparece en Favoritos cuando el rol fue verificado. Un usuario sin permiso no recibe el panel.
- El panel administra líneas, paradas, recorridos, horarios y alertas, con búsqueda, paginación, formularios y confirmación de eliminación.
- Al crear un recorrido, añade después al menos dos paradas en «Secuencia de paradas». Los tiempos se expresan en minutos acumulados; la primera debe comenzar en cero. Al reordenar, ajusta los tiempos para que sean crecientes.
- La eliminación de líneas y recorridos puede eliminar sus registros relacionados. El panel lo advierte y solicita confirmación. Las paradas usadas en recorridos no se pueden eliminar hasta quitar su asociación.
- Todos los registros nuevos de líneas, paradas y alertas se identifican como demostración. El panel no administra cuentas ni asigna permisos.

## Contratos privados

Las mutaciones requieren `Origin` igual al origen de la aplicación y JSON de tamaño limitado. Todas las operaciones acceden a Supabase con la sesión del usuario, sin omitir RLS.

| Endpoint | Contrato |
| --- | --- |
| `POST /api/auth` | `{action:"login"\|"signup",email,password}` o `{action:"logout"}`. Registro devuelve `confirmationRequired`; errores de credenciales no exponen detalles del proveedor. |
| `GET /api/favorites` | `{data:[{id,line_id,stop_id}]}` del usuario actual. |
| `POST /api/favorites` | `{kind:"line"\|"stop",targetId:UUID}`. Guardar un duplicado es idempotente. |
| `DELETE /api/favorites` | Mismo contrato; solo elimina la referencia del propietario verificado. |
| `GET /api/admin/{entity}` | `page` y `q` opcionales, 20 registros por página; `{data,page,total}`. Para horarios, `q` debe ser HH:MM. |
| `POST /api/admin/{entity}` | `{values:{...campos}}`; permite solo `lines`, `stops`, `routes`, `schedules`, `service_alerts`. |
| `PATCH /api/admin/{entity}` | `{id:UUID,values:{...campos}}`; enviar todos los campos del formulario. |
| `DELETE /api/admin/{entity}` | `{id:UUID}`. |
| `PUT /api/admin/sequences` | `{routeId:UUID,stops:[{stop_id:UUID,elapsed_seconds:integer}]}`. Entre 2 y 50 paradas, sin repeticiones. El orden de la lista define la secuencia. |

Errores: `{error:string}`, con 400 para datos inválidos, 401 sin sesión, 403 sin permiso u origen inválido, 404 si el recurso no existe, 409 para duplicados o relaciones que impiden borrar, 413 por tamaño excesivo y 503 ante fallos de configuración o conexión. Supabase también limita solicitudes de Auth; se conserva el estado 429 cuando corresponde.

## Pruebas

```powershell
npm test
npm run typecheck
npm run lint
npm run build
$env:PLAYWRIGHT_CHANNEL='msedge'
npm run test:e2e
npm run test:connected
```

`test:e2e` deshabilita Supabase para probar acceso, registro, navegación, móvil y rechazo de endpoints. `test:connected` utiliza `.env` y datos demo: verifica catálogo, redirección a login al guardar sin sesión, rechazo de APIs privadas y un viaje con transbordo. No crea cuentas ni escribe datos del proyecto.

Las pruebas unitarias de handlers utilizan Supabase simulado; no sustituyen la verificación de RLS en PostgreSQL. Para ejecutar `tests/supabase.integration.test.ts`, utiliza **un proyecto de pruebas** con ambas migraciones, el seed y tres cuentas confirmadas distintas, sin favoritos de uso personal. Asigna solo a la tercera el rol administrador. Configura en un archivo de entorno ignorado:

```text
RUN_SUPABASE_INTEGRATION=1
TEST_USER_A_EMAIL=
TEST_USER_A_PASSWORD=
TEST_USER_B_EMAIL=
TEST_USER_B_PASSWORD=
TEST_ADMIN_EMAIL=
TEST_ADMIN_PASSWORD=
```

Ejecuta `npm test -- tests/supabase.integration.test.ts`. La suite crea registros temporales, comprueba aislamiento, duplicados, denegación de autoasignación administrativa y sustitución atómica de secuencias, y limpia sus registros al finalizar. Sin activación explícita, esas cuatro pruebas se reportan como omitidas. No se ejecutaron en esta entrega por no disponer de cuentas de prueba dedicadas.

La visualización pública de alertas y la recuperación de contraseña no forman parte de esta entrega. Las alertas ya pueden administrarse; no alteran automáticamente el grafo del planificador.
