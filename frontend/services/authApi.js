export async function login(email, password) {
  await new Promise((resolve) => setTimeout(resolve, 700))
  if (!email.includes("@") || password.length < 6) throw new Error("INVALID_CREDENTIALS")
  return { token: `demo-session-${Date.now()}`, user: { email } }
}
