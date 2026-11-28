# Lugares de Cusco y trazados por calles

## Colectivos investigados (24 de noviembre de 2026)

La red pública incluye **10 líneas y sus 20 sentidos completos**: Batman (RTU-23), Correcaminos (RTU-18), Satélite (RTU-02), Patrón de San Jerónimo (RTU-01), El Dorado (RTU-04), Pegaso (RTU-05), Liebre (RTU-09), Columbia (RTU-10), Rápidos (RTU-15) y Ttio la Florida (RTU-17). Las secuencias y duraciones completas están en `src/data/cusco-route-sequences.json`; las identidades y notas, en `src/data/cusco-operators.ts`. Las fichas enlazan al PDF y página de cada sentido.

El planificador, `/lineas`, los detalles por código (por ejemplo `/lineas/RTU-23`) y `/paradas` funcionan sin configurar Supabase. La búsqueda del catálogo admite nombres sin tildes, códigos y todas las paradas. No requiere migración ni modifica la base remota. Los favoritos de esta red se guardan en el navegador; los favoritos de servicios administrados mantienen su almacenamiento en Supabase.

La identidad y códigos se contrastaron con el [registro municipal de empresas](https://transito.cusco.gob.pe/transitapp/index.php/_GENERAL/empresa/empresaListar). Los recorridos proceden de los diez PDF de Moovit conservados en `data/cusco-route-sources/`. `scripts/import-cusco-routes.py` extrae la columna de paradas y rechaza la importación si el número extraído no coincide con la cantidad declarada o falta una duración o un sentido. Requiere Python y `pdfplumber`. Los nombres genéricos o repetidos se conservan como ocurrencias distintas identificadas por línea, sentido y posición. Solo una lista explícita de lugares reconocibles permite proponer transbordos por nombre; el embarque y la caminata deben confirmarse.

Pegaso publica 06:00–22:00; las otras líneas salvo Batman, 05:00–22:00 diariamente, hora de Lima. Batman queda pendiente de confirmación: Moovit publica 05:30–10:30 y [WikiRoutes, actualizado en 2023](https://wikiroutes.info/en/cusco?routes=91704), 05:30–22:30. Para Batman se calcula únicamente dentro de la franja matinal común a ambas publicaciones; no se garantiza operación fuera de ella. Las ventanas se interpretan desde cabecera. Los cambios por feriados y alteraciones operativas requieren consulta al operador.

`buildCuscoNetwork()` alimenta el planificador con secuencias completas, identificadores estables y ambos sentidos. La búsqueda admite hasta dos transbordos, reserva cinco minutos para cambiar de bus y devuelve hasta tres alternativas. Una cola de prioridad y límites por estado mantienen la búsqueda acotada. D1/D2/D3 dejan de servirse como red principal; los servicios adicionales creados por administradores se incorporan cuando Supabase está disponible.

**Modelo de tiempos:** se reparte uniformemente la duración total publicada entre los tramos y se supone una espera media de cinco minutos por abordaje. No son mediciones por tramo ni salidas del operador. No se generan tablas ficticias de horarios. La API etiqueta los resultados como `estimated` y `timingBasis: estimated-published-routes`; la interfaz informa las hipótesis. No hay fuente conectada de GPS de buses ni alertas para estas líneas.

**Mapa y acompañamiento:** el mapa dibuja los veinte sentidos usando trazados colaborativos de WikiRoutes, conservados en `data/cusco-shape-sources/` con URL y fecha de consulta. `scripts/import-cusco-shapes.mjs` importa los mapas públicos y `scripts/build-cusco-shapes.mjs` los vincula con las secuencias mediante nombres y orden, rechazando correspondencias insuficientes. `src/data/cusco-route-shapes.json` guarda los trazados y referencias. Las fuentes difieren en versiones y cantidad de paradas: los límites del tramo se estiman sobre el trazado publicado entre nombres coincidentes; no se unen los paraderos en línea recta. La interfaz muestra trazos discontinuos, un color por línea y marcadores A/B/↔ expresamente referenciales. Solo se adjunta la porción del viaje seleccionado y se invalida si cambia la secuencia. Estas referencias no completan las coordenadas verificadas de los paraderos ni habilitan avance GPS. El acompañamiento sigue siendo manual. Los lugares OSM conocidos mantienen sus marcadores separados.

**Validación actual:** `npm run test:routes` comprueba los veinte sentidos mediante la API, navegación de catálogo a viaje, lista completa, favoritos locales y diseño móvil sin Supabase. En Windows se puede usar `PLAYWRIGHT_CHANNEL=msedge`. Las pruebas unitarias verifican integridad, sentidos, cierre, transbordos y exclusión de puntos sin coordenadas. Las pruebas antiguas de `tests/places` con D1/D2/D3 corresponden a la red histórica y requieren actualizar sus escenarios.

## Red histórica de prueba y trazados OSM

Los doce lugares de `src/data/cusco-places.json` se consultaron en OpenStreetMap mediante Overpass. El archivo conserva nombre, coordenadas, referencia OSM individual, nombre anterior y fecha de consulta. Las respuestas originales están en `data/cusco-osm-source.json` y `data/cusco-osm-extra-source.json`. Los datos cartográficos se atribuyen a [OpenStreetMap contributors, licencia ODbL](https://www.openstreetmap.org/copyright).

Son puntos de referencia reales, no ubicaciones verificadas de paraderos oficiales. Para elementos OSM que son áreas se utiliza el centro de su caja cartográfica; no necesariamente coincide con su entrada. Las líneas D1, D2 y D3, la secuencia de lugares y todos los horarios siguen siendo un modelo de prueba sin operador verificado. `is_demo` se mantiene como indicador de pertenencia a esa red de prueba aunque el lugar exista realmente.

## Activar en una base existente

Ejecuta `supabase/migrations/202611200003_cusco_places.sql` en el SQL Editor de Supabase y recarga la aplicación. No repitas la migración inicial ni el seed. La migración conserva los identificadores, secuencias y favoritos; solo actualiza los registros semilla con sus nombres anteriores o los nuevos nombres conocidos. Si un administrador personalizó esos nombres, se conserva su edición y debe revisar manualmente las coordenadas correspondientes.

La clave pública de `.env` no permite aplicar migraciones. Este cambio SQL no se ejecutó automáticamente en el proyecto remoto.

## Cómo se dibujan las calles

`src/data/cusco-roads.json` contiene 24 segmentos dirigidos de calle, repartidos en 6 recorridos (ida y regreso). Se calcularon con el [servicio OSRM de FOSSGIS](https://routing.openstreetmap.de/about.html) usando perfil vehicular, orden de los lugares y geometrías GeoJSON detalladas. Se almacenan distancia, nombres de calles, coordenadas de referencia y fecha del cálculo.

El perfil vehicular utiliza restricciones de circulación de los datos OSM. No valida permisos específicos de buses, condiciones actuales, tráfico, obras ni rutas autorizadas de operadores. Los accesos viales se ajustan a calles cercanas, hasta 250 m del punto de referencia. El planificador conserva sus duraciones simuladas; no transforma el tiempo de conducción de OSRM en un horario real de transporte público.

El servidor adjunta únicamente los segmentos del itinerario seleccionado y la interfaz los dibuja con el color de cada conexión. No se conecta una parada con otra mediante líneas rectas. Si falta una geometría, se informa en el resultado sin dibujarla. Si cambian las coordenadas o el orden del recorrido, se invalida el trazado guardado para no mostrar una ruta antigua.

Las búsquedas no llaman a un servicio público de routing: utilizan los trazados guardados. Para regenerarlos después de revisar y actualizar el catálogo de referencia:

```powershell
node scripts/build-road-geometries.mjs
```

El script hace seis solicitudes secuenciales, con una pausa de 1,1 segundos, identificación de la aplicación y límite de espera. Respeta el máximo de una consulta por segundo del proveedor. No se deben ejecutar múltiples copias en paralelo ni usarlo para descargas masivas. La cartografía y la atribución se mantienen visibles en el mapa, junto con un enlace para corregirlo. El trazado utiliza el formato descrito en la [API oficial de OSRM](https://project-osrm.org/docs/v26.5.0/http).

Para incorporar recorridos nuevos del panel administrativo, primero hay que incorporar sus puntos y secuencia al catálogo de referencia, revisar las fuentes y regenerar las geometrías; no se calculan automáticamente desde el panel en esta entrega.

## Verificación

- Ocho pruebas unitarias verifican lugares y geometrías, selección parcial de tramos, sentido de circulación, transbordos e invalidación por cambios.
- `npm.cmd run test:places` verifica en navegador los dos trazados de un viaje con transbordo, colores distintos, ausencia de «demo» en los selectores y adaptación móvil. Usa un doble de Supabase de solo lectura con los datos de referencia; no modifica la base remota. Los servidores de prueba usan los puertos 3100 y 54329 y una carpeta de compilación separada.
- `npm.cmd run test:connected` verifica la instancia configurada; omite el viaje nuevo mientras la migración 003 no esté aplicada.
- Ejemplo: Mercado de San Pedro → Terminal Terrestre de Cusco, 08:00, devuelve 54 minutos y un transbordo con los horarios simulados.
