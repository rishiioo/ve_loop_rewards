// Central HTTP client. Every request carries the JWT from the auth store and
// every response is unwrapped from the backend's { success, data } envelope.
const BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/api\/?$/, "").replace(/\/$/, "");
export const TOKEN_KEY = "veloop_token";

export class ApiError extends Error {
  constructor(code, message, status) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export function getToken() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/**
 * @param {string} path
 * @param {{ method?: string, body?: any, headers?: Record<string, string>, auth?: boolean }} [options]
 */
export async function request(
  path,
  { method = "GET", body, headers = {}, auth = true } = {},
) {
  const finalHeaders = { ...headers };
  if (body !== undefined) finalHeaders["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "NETWORK_ERROR",
      "Unable to reach the server. Please try again.",
      0,
    );
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON response */
  }
  if (!res.ok || (json && json.success === false)) {
    const code =
      (json && json.code) ||
      (res.status === 401 ? "UNAUTHENTICATED" : "SERVER_ERROR");
    throw new ApiError(
      code,
      (json && json.message) || "Something went wrong. Please try again.",
      res.status,
    );
  }
  return json;
}
