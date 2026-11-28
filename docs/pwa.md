# Instalación como aplicación

Cusco Conecta incluye manifiesto, iconos, instalación desde el pie de página y una pantalla de respaldo sin conexión. En navegadores compatibles, el botón utiliza el diálogo nativo de instalación; en iPhone explica cómo añadirla desde Safari.

## Publicación

Ejecuta `npm run build` y `npm start` detrás de una dirección HTTPS con un certificado válido. Una dirección LAN como `http://192.168.0.218:3000` no habilita service workers ni la instalación completa. `localhost` permite pruebas locales sin HTTPS; para probar desde un teléfono se necesita HTTPS de confianza en el dispositivo.

El service worker se registra en producción. En desarrollo solo se habilita con `NEXT_PUBLIC_ENABLE_PWA=1`, utilizado por la configuración de pruebas `playwright.pwa.config.ts`.

## Alcance

- La instalación abre `/direcciones` en una ventana independiente.
- La aplicación necesita conexión para calcular viajes, consultar cuentas y cargar mapas.
- El worker almacena únicamente `/offline.html` y tres iconos. No almacena APIs, páginas autenticadas, archivos de Next ni teselas de mapas.
- Los avisos de viaje y la simulación siguen requiriendo que la aplicación esté abierta. No se incluye push en segundo plano.
- Las actualizaciones consultan la red. El worker elimina solo versiones antiguas de su propia caché.

Los iconos se regeneran desde `src/app/icon.svg` mediante `node scripts/build-pwa-icons.mjs`, usando Sharp incluido con Next.js.

## Verificación

`npm exec playwright test -- --config playwright.pwa.config.ts` comprueba el manifiesto, los iconos, el flujo de instalación, las instrucciones de iPhone y la recuperación de conexión. La instalación nativa final depende del navegador y se comprueba manualmente en el dispositivo de destino.
