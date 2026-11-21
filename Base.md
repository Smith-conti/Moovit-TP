Actúa como arquitecto de software senior y desarrollador full-stack especializado en Next.js, TypeScript, Supabase, PostgreSQL, PostGIS y Vercel.

PROYECTO: Plataforma web de planificación de transporte público para Cusco, Perú.

CONTEXTO:
Se desea implementar un prototipo tecnológico funcional inspirado en las funcionalidades de Moovit, sin utilizar su marca ni copiar sus diseños o código. El objetivo es construir una plataforma independiente que permita planificar viajes, consultar líneas, recorridos, paradas y horarios, guardar favoritos y administrar la red de transporte.

El proyecto parte de una propuesta de diseño de software documentada mediante arquitectura por capas, modelos UML de clases, un diagrama de secuencia y un modelo entidad-relación.

OBJETIVO PRINCIPAL:
Construir un MVP real, responsive, funcional y desplegable en Vercel, con base de datos y autenticación mediante Supabase. Debe poder funcionar con datos de demostración claramente identificados como tales y permitir incorporar información verificada de operadores de transporte posteriormente.

STACK OBLIGATORIO:
- Next.js con App Router y TypeScript.
- Tailwind CSS y shadcn/ui.
- Leaflet y OpenStreetMap para visualización cartográfica.
- Supabase PostgreSQL como base de datos.
- Supabase Auth para autenticación.
- PostGIS para consultas geoespaciales, si está habilitado en el proyecto Supabase.
- Next.js Route Handlers para endpoints y lógica que deba ejecutarse en servidor.
- Zod para validación de datos.
- Vitest para pruebas unitarias y Playwright para pruebas end-to-end.
- GitHub para control de versiones y Vercel para despliegue.

No utilizar Firebase, Prisma, MongoDB, SQLite ni un servidor FastAPI separado. Minimizar dependencias innecesarias.

ARQUITECTURA:
1. Presentación: páginas, componentes UI, mapas y formularios.
2. Aplicación: casos de uso y coordinación de operaciones.
3. Dominio: entidades y algoritmos de planificación.
4. Infraestructura: repositorios Supabase, integración de datos y servicios externos.

Aplicar separación de responsabilidades, componentes reutilizables, tipado estricto y arquitectura modular. Evitar complejidad innecesaria y microservicios prematuros.

MÓDULOS:

A. DIRECCIONES:
- Seleccionar origen y destino mediante paradas registradas.
- Mostrar alternativas de viaje sobre la red disponible.
- Calcular duración estimada y número de transbordos.
- Mostrar itinerarios paso a paso y tramos del viaje.
- Dibujar rutas y paradas en el mapa.
- Manejar errores y ausencia de rutas sin inventar trayectos.
- Las rutas deben calcularse sobre conexiones reales del grafo de demostración, no mediante líneas rectas entre puntos arbitrarios.

B. PARADAS:
- Mapa interactivo centrado inicialmente en Cusco.
- Consultar paradas registradas y buscar por nombre.
- Mostrar líneas que pasan por cada parada.
- Consultar horarios programados.
- Diferenciar información programada, simulada, desactualizada o no disponible.
- Solicitar geolocalización al usuario solo cuando sea necesaria y con consentimiento.

C. LÍNEAS:
- Catálogo de líneas.
- Filtros y buscador.
- Detalle de cada línea.
- Recorridos por sentido.
- Secuencia ordenada de paradas.
- Horarios programados.
- Representación geográfica de recorridos cuando existan geometrías verificadas o trazadas para demostración.

D. FAVORITOS:
- Inicio de sesión con Supabase Auth.
- Guardar y eliminar líneas y paradas favoritas.
- Evitar duplicados.
- Proteger la información mediante Row Level Security.
- El usuario solo puede acceder a sus propios favoritos.

E. ALERTAS:
- Registrar interrupciones y cambios de servicio.
- Mostrar avisos asociados a líneas o paradas.
- Inicialmente utilizar alertas simuladas y etiquetadas.
- No afirmar que existen llegadas en tiempo real hasta conectar proveedores reales.
- En una fase posterior se podrán incorporar notificaciones.

F. ADMINISTRACIÓN:
- Acceso restringido mediante un rol de administrador verificado en el servidor y en PostgreSQL.
- CRUD de líneas, paradas, recorridos, secuencias y horarios.
- Gestión de alertas.
- Validación de coordenadas y formularios.
- Interfaz de tablas, búsqueda, formularios y mensajes de confirmación.
- Las cuentas públicas nunca podrán autoasignarse permisos administrativos.

BASE DE DATOS SUPABASE:
Diseñar migraciones SQL versionadas con las siguientes entidades:
- profiles
- lines
- stops
- routes
- route_stops
- schedules
- arrivals
- favorites
- service_alerts

Requisitos de modelado:
- Utilizar UUID y claves foráneas cuando corresponda.
- route_stops debe conservar el orden de cada parada.
- Crear restricciones únicas para (route_id, sequence).
- Evitar que un usuario guarde el mismo favorito más de una vez.
- Diseñar una representación de favoritos con integridad referencial, evitando referencias polimórficas sin validar.
- Definir índices para líneas, paradas, recorridos, horarios y consultas geográficas.
- Almacenar geometrías geográficas con PostGIS cuando corresponda.
- Diferenciar horarios programados de observaciones dinámicas.
- Conservar fecha, fuente y vigencia de las llegadas.
- Definir restricciones CHECK y políticas de eliminación apropiadas.
- No guardar historiales de ubicación innecesarios.
- Implementar políticas RLS para todas las tablas expuestas mediante la API.
- No exponer jamás credenciales privilegiadas al cliente.
- Preparar datos seed idempotentes.

DATOS INICIALES:
Crear una red pequeña de demostración situada en Cusco, Perú.
- Incluir al menos 3 líneas de ejemplo.
- Incluir al menos 12 puntos de referencia de Cusco, con conexiones de prueba que permitan viajes directos y con transbordos.
- Usar nombres y coordenadas de lugares reales de Cusco, con fuentes cartográficas documentadas, sin añadir «demo» a sus nombres. Identificarlos como puntos de referencia y no como paraderos oficiales verificados.
- NO afirmar que estos recorridos son rutas reales de operadores existentes.
- Incorporar horarios simulados coherentes y una alerta de prueba.
- Documentar todos los datos semilla.

MOTOR DE PLANIFICACIÓN:
Implementar un grafo dirigido con paradas, tramos y transbordos.
- Calcular caminos mediante Dijkstra o una alternativa apropiada.
- Utilizar duración de tramos y penalizaciones por transbordos.
- Respetar el sentido de circulación.
- Devolver una o varias alternativas válidas.
- Evitar ciclos e itinerarios imposibles.
- Si el horario disponible no permite un trayecto, informar la limitación.
- Mantener separado el algoritmo del acceso a datos.
- Añadir pruebas de viajes directos, transbordos, rutas inexistentes y errores de entrada.
- No confundir duración calculada de demostración con predicción real de tráfico.

DISEÑO:
- Interfaz moderna, minimalista y profesional.
- Responsive, priorizando dispositivos móviles.
- Navegación principal: Direcciones, Paradas, Líneas y Favoritos.
- Panel lateral o inferior para búsqueda y resultados.
- Mapa como elemento central.
- Componentes de shadcn/ui con accesibilidad.
- Estados de carga, vacío, error y éxito.
- Modo claro y oscuro si no añade complejidad excesiva.
- Mensajes e interfaz en español.
- No copiar la identidad visual ni logotipos de Moovit.
- Utilizar una identidad provisional independiente.

SEGURIDAD:
- Sesiones seguras mediante Supabase Auth.
- RLS aplicada en PostgreSQL, no solo validación en frontend.
- Validación Zod en el servidor para entradas sensibles.
- Protección contra acceso administrativo no autorizado.
- Secretos exclusivamente en variables de entorno.
- Políticas de permisos mínimos.
- Gestión de fallos de Supabase y proveedores externos.
- HTTPS en despliegue.
- Evitar registrar información personal sensible.

RENDIMIENTO:
- Componentes cliente únicamente cuando sean necesarios.
- Carga dinámica del mapa para evitar errores de SSR.
- Consultas paginadas cuando corresponda.
- Evitar N+1 queries.
- Índices y consultas eficientes.
- Controlar vigencia y caché de datos dinámicos.
- El cálculo de rutas debe poder ejecutarse dentro de los límites de ejecución del hosting.
- No introducir procesos persistentes incompatibles con Vercel.

ESTRUCTURA SUGERIDA:
src/
  app/
    page.tsx
    direcciones/
    paradas/
    lineas/
    favoritos/
    admin/
    login/
    api/
  components/
    ui/
    layout/
    maps/
    transport/
  features/
    planner/
    stops/
    lines/
    favorites/
    alerts/
    admin/
  lib/
    supabase/
    validation/
    auth/
  domain/
    entities/
    services/
    routing/
  types/
supabase/
  migrations/
  seed.sql
tests/
public/
.env.example
README.md

Puedes adaptar esta estructura si hay una alternativa claramente más mantenible.

ENDPOINTS:
- GET /api/lines
- GET /api/lines/[id]
- GET /api/stops
- GET /api/stops/[id]
- POST /api/planner
- Endpoints administrativos protegidos cuando sean necesarios.
- Para favoritos se puede utilizar el SDK de Supabase con políticas RLS apropiadas.
- Documentar contratos, entradas, salidas, errores y paginación.

DESPLIEGUE:
- Preparar el proyecto para Vercel.
- Definir variables de entorno en .env.example.
- Usar NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY para el cliente.
- Mantener secretos privados exclusivamente en servidor, si son necesarios.
- Configurar correctamente Supabase Auth y los dominios autorizados.
- No incluir ninguna contraseña, token o clave real en el repositorio.
- Elaborar instrucciones para ejecutar migraciones, cargar datos seed, iniciar el desarrollo y desplegar.
- Tener en cuenta los límites de Vercel Hobby y Supabase Free.
- Respetar la política de uso de teselas de OpenStreetMap; no asumir acceso ilimitado a un servidor público de mapas.

FASES DE DESARROLLO:

FASE 1: Revisar el repositorio, establecer arquitectura y crear el proyecto Next.js.
FASE 2: Crear migraciones, restricciones, datos seed y políticas RLS.
FASE 3: Crear interfaz, navegación y mapa.
FASE 4: Desarrollar catálogo de líneas y paradas.
FASE 5: Implementar el planificador de rutas.
FASE 6: Implementar autenticación, favoritos y panel administrativo.
FASE 7: Implementar alertas, validaciones y pruebas.
FASE 8: Preparar el despliegue y la documentación.

METODOLOGÍA DE TRABAJO:
1. Antes de editar, inspecciona el repositorio y detecta su estado.
2. No sobrescribas archivos existentes sin necesidad.
3. Presenta una arquitectura breve y un plan de implementación.
4. Luego comienza a implementar, sin detenerte únicamente en la planificación.
5. Trabaja por fases con entregables ejecutables.
6. Ejecuta las pruebas, TypeScript, lint y build cuando el entorno lo permita.
7. Corrige los errores encontrados.
8. Si faltan credenciales Supabase o Vercel, deja la integración preparada con variables de entorno y explica exactamente qué configurar.
9. Nunca inventes despliegues, resultados de pruebas, URLs o credenciales.
10. No añadas funcionalidades fuera del alcance del MVP sin justificación.

CRITERIOS DE ACEPTACIÓN:
- El proyecto compila y puede ejecutarse localmente.
- Las pantallas principales funcionan.
- Los datos de demostración están correctamente identificados.
- Las paradas y recorridos se muestran en el mapa.
- El motor calcula viajes directos y con transbordos.
- Los favoritos se mantienen por usuario.
- El panel administrativo está protegido.
- Las restricciones de base de datos y RLS se verifican.
- Existen pruebas unitarias y de integración para funcionalidades críticas.
- El repositorio contiene README y .env.example.
- La aplicación está lista para despliegue en Vercel cuando se proporcionen las credenciales necesarias.

DECISIONES PARA SIMPLIFICAR EL MVP:
Estas decisiones concretan los requisitos anteriores y tienen prioridad cuando exista ambigüedad.

1. ALCANCE Y DATOS:
- Implementar una sola ciudad y una red pequeña: 3 conexiones de prueba y al menos 12 lugares reales de Cusco. Los horarios siguen siendo simulados.
- Origen y destino se seleccionan exclusivamente entre paradas registradas. No incluir geocodificación, rutas a pie ni seguimiento de vehículos.
- Entregar una alternativa válida por consulta. Las alternativas múltiples, las notificaciones y el modo oscuro quedan para después del MVP.
- No integrar operadores ni proveedores de llegadas en tiempo real. La tabla arrivals queda preparada, sin generar observaciones ficticias como si fueran reales.

2. HORARIOS Y MOTOR:
- Utilizar la zona horaria America/Lima. El usuario puede indicar fecha y hora de salida; por defecto se utiliza el momento actual.
- En el MVP, los servicios siguen el mismo horario todos los días, sin feriados ni excepciones. Mostrar esta limitación en la interfaz y documentarla.
- Cada registro de schedules representa una salida programada desde la primera parada de un recorrido. Generar un conjunto pequeño de salidas explícitas en el seed.
- Guardar en route_stops el tiempo acumulado en segundos desde la primera parada: cero para la primera y estrictamente creciente para las siguientes. Derivar de él los tiempos de cada tramo y de paso.
- Cada route representa un recorrido en un sentido. Su secuencia no repite paradas en el MVP; el sentido contrario se registra como otro recorrido.
- Implementar Dijkstra dependiente de la hora, considerando la parada y el recorrido o salida abordada para identificar transbordos correctamente.
- Minimizar la hora estimada de llegada. Incluir las esperas reales según los horarios programados y un mínimo de 5 minutos para cambiar de recorrido, sin añadir otra penalización artificial.
- Permitir transbordos únicamente en la misma parada compartida. No conectar paradas cercanas automáticamente ni permitir continuar en un servicio que ya pasó.
- Buscar únicamente salidas de la fecha seleccionada. Si el viaje requiere un servicio del día siguiente, informar que queda fuera del alcance del MVP.
- Separar el cálculo del acceso a Supabase y probarlo con datos en memoria.

3. BASE DE DATOS Y AUTORIZACIÓN:
- Requerir PostGIS y habilitarlo mediante una migración. Si no está disponible, mostrar un error de configuración y documentar su habilitación; no mantener una segunda implementación geoespacial.
- Representar favoritos con user_id y dos referencias opcionales, line_id y stop_id, exigiendo mediante CHECK que exactamente una esté presente. Utilizar índices únicos parciales para evitar duplicados.
- Crear una tabla adicional admin_users con user_id como clave primaria y referencia a auth.users. El primer administrador se asigna manualmente mediante SQL en el panel de Supabase.
- Ningún cliente público puede insertar, actualizar ni eliminar admin_users. Verificar la pertenencia en servidor y mediante una función de autorización de PostgreSQL para las políticas RLS, con search_path fijo y permisos mínimos.
- profiles contiene únicamente información editable de perfil, nunca un rol que el usuario pueda cambiar.
- Permitir lectura pública de la red de transporte y las alertas. Restringir sus escrituras a administradores y el acceso a favoritos al propietario.

4. CONFIGURACIÓN Y DEMOSTRACIÓN:
- Usar Supabase tanto para la demostración como para la aplicación desplegada. No construir un backend alternativo ni un modo persistente local sin Supabase.
- Sin variables de entorno, mostrar instrucciones de configuración sin bloquear la compilación. Las pruebas unitarias del motor deben funcionar sin credenciales.
- Las pruebas de integración de base de datos y RLS requieren una instancia de Supabase de pruebas. Si no está disponible, reportarlas como no ejecutadas.
- Identificar visiblemente los datos y horarios de demostración en las pantallas donde se consultan.

5. ENTREGABLES VERIFICABLES:
- Fases 1 y 2: estructura ejecutable, .env.example, migraciones, seed idempotente e instrucciones para configurar Supabase y asignar el primer administrador.
- Fases 3 y 4: navegación, mapa y consulta de líneas, recorridos y paradas con los datos cargados en Supabase.
- Fase 5: un viaje directo, uno con transbordo y respuestas claras para entradas inválidas, ausencia de conexiones y horarios sin servicio.
- Fases 6 y 7: autenticación, favoritos, administración y alertas; verificar aislamiento entre dos usuarios, rechazo de escrituras anónimas y rechazo de administración para un usuario normal.
- Fase 8: TypeScript, lint, pruebas y build; documentar resultados reales y cualquier verificación pendiente por configuración externa.

EMPIEZA AHORA:
Revisa el proyecto actual, crea un plan técnico conciso y ejecuta la Fase 1 y la Fase 2. Continúa con las siguientes fases en la misma sesión si el entorno y el contexto disponibles lo permiten. Informa al final qué archivos creaste, qué comandos ejecutaste, qué pruebas pasaron y qué configuración externa falta.
