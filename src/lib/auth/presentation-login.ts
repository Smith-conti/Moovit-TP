export function presentationLogin(host: string) {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.PRESENTATION_LOGIN_ENABLED !== "true" ||
    !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)
  )
    return undefined;
  const email = process.env.PRESENTATION_LOGIN_EMAIL;
  const password = process.env.PRESENTATION_LOGIN_PASSWORD;
  return email && password ? { email, password } : undefined;
}
