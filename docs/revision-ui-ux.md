# Revisión UI/UX

Revisión realizada el 26 de noviembre de 2026.

## Alcance

Inicio y planificación, paraderos, catálogo y detalle de líneas, favoritos, acceso y página no encontrada. Comprobación de siete pantallas en anchos de 320, 390, 768 y 1440 píxeles. Inspección adicional de administración con sesión y datos de prueba.

## Cambios aplicados

- Espaciado y jerarquía de títulos en las tarjetas del catálogo de líneas.
- Enlaces para saltar al mapa desde el detalle de línea, los paraderos y los resultados del viaje.
- Tamaño propio para casillas de selección y botones de opción.
- Mayor contraste en textos secundarios y campos vacíos.
- Avisos de posiciones de referencia visibles también en móvil.
- Nombre accesible del enlace de cuenta cuando se oculta su texto en pantallas pequeñas.
- Mensajes que distinguen los favoritos locales de los datos de una cuenta.
- Error de almacenamiento de favoritos mostrado dentro de la pantalla.
- Control para mostrar u ocultar la contraseña.
- Mensajes de error orientados al usuario.

## Verificación y límites

La auditoría automatizada comprueba desbordamiento horizontal, etiquetas de campos, nombres de acciones, montaje de mapas y errores de ejecución. Las capturas quedan en `test-results/ux-review/`. Se mantienen las pruebas de planificación, mapas, filtros y avisos de viaje.

La inspección administrativa utiliza un servidor de datos de prueba; no acredita operaciones contra una base de datos real. La revisión no constituye una certificación de accesibilidad. Las ubicaciones de referencia y los tiempos estimados mantienen su aviso y requieren validación de campo.
