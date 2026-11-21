# Autocompletado para la presentación

El login puede rellenar correo y contraseña de una cuenta existente de Supabase. No crea cuentas ni inicia sesión por sí solo. Se habilita únicamente con `next dev` y acceso desde localhost; está desactivado en producción.

Completa estas entradas en tu `.env` ignorado por Git:

```dotenv
PRESENTATION_LOGIN_ENABLED=true
PRESENTATION_LOGIN_EMAIL=correo-de-tu-cuenta-de-presentacion
PRESENTATION_LOGIN_PASSWORD="contraseña-de-esa-cuenta"
```

Usa una cuenta dedicada a la demostración: al habilitar esta función, sus credenciales se envían deliberadamente al formulario local. No uses variables con prefijo `NEXT_PUBLIC_` ni incluyas valores reales en código, documentación o `.env.example`.

Reinicia con `npm.cmd run dev` y abre `http://localhost:3000/login`. Solo tendrás que pulsar «Iniciar sesión». Si ya estás autenticado, primero cierra sesión desde Favoritos.

Al cambiar a «Crear una cuenta», los campos quedan vacíos; al volver al login se restablecen los valores configurados. Para desactivarlo, cambia `PRESENTATION_LOGIN_ENABLED=false` y reinicia el servidor.
