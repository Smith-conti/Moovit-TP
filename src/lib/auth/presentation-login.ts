export function presentationLogin(host: string) {
  const configuredHosts = process.env.PRESENTATION_LOGIN_HOSTS?.trim();
  const defaultHosts = process.env.NODE_ENV === "development" ? "localhost,127.0.0.1,[::1],192.168.0.218" : "";
  const permittedHosts = new Set((configuredHosts || defaultHosts).split(",").map((value) => value.trim().toLowerCase()).filter(Boolean));
  const hostname = host.toLowerCase().replace(/:\d+$/, "");
  if (
    process.env.PRESENTATION_LOGIN_ENABLED !== "true" ||
    !permittedHosts.has(hostname)
  )
    return undefined;
  const email = process.env.PRESENTATION_LOGIN_EMAIL;
  const password = process.env.PRESENTATION_LOGIN_PASSWORD;
  const username = process.env.PRESENTATION_LOGIN_USERNAME?.trim();
  return email && password ? { email, password, ...(username ? { username } : {}) } : undefined;
}
