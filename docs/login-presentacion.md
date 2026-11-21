# Autocompletado para la presentación

## Crear la primera cuenta

Abre `/login`, pulsa «Crear cuenta», introduce un correo que puedas consultar y una contraseña de 8 a 128 caracteres y envía el formulario. El proyecto Supabase conectado permite registros por correo y actualmente exige confirmar la dirección. Revisa el mensaje de confirmación; si no llega, utiliza «Reenviar correo de confirmación». Después inicia sesión.

La cuenta se crea en **Supabase Authentication → Users**. La fila de `public.profiles` se crea cuando la sesión queda autenticada (confirmación, registro con sesión o inicio de sesión), sin sobrescribir un perfil existente ni asignar privilegios administrativos. No hay que insertar contraseñas en SQL ni en tablas públicas.

La creación de la primera cuenta real sigue pendiente del correo que el usuario elija. Las cuentas `@example.test` pertenecen únicamente al servicio aislado de pruebas y no existen en el Supabase del proyecto.

## Rellenar el formulario automáticamente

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
