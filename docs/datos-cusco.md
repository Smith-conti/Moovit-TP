# Lugares de Cusco y trazados por calles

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
