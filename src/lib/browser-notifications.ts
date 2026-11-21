export async function requestNotifications() {
  if (!("Notification" in window))
    return "Este navegador no permite notificaciones. Los avisos seguirán apareciendo en pantalla.";
  try {
    const permission = await Notification.requestPermission();
    return permission === "granted"
      ? "Notificaciones activadas mientras esta pantalla esté abierta."
      : "No se concedió permiso. Los avisos seguirán apareciendo en pantalla.";
  } catch {
    return "No se pudieron activar las notificaciones. Usa los avisos en pantalla.";
  }
}
export function notify(title: string, body: string, tag: string) {
  if (
    typeof window === "undefined" ||
    !("Notification" in window) ||
    Notification.permission !== "granted"
  )
    return;
  try {
    new Notification(title, { body, tag });
  } catch {
    /* In-app messages remain available where the native constructor is unsupported. */
  }
}
