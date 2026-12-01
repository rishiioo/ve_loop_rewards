import { request } from "./apiClient";

// All functions return the unwrapped `data` payload. The JWT is attached by apiClient.
export const getStreak = async () => (await request("/api/daily-streak")).data;
export const getStatus = async () =>
  (await request("/api/daily-streak/status")).data;
export const getHistory = async (page = 1, limit = 20) =>
  (await request(`/api/daily-streak/history?page=${page}&limit=${limit}`)).data;
export const ackReset = async () =>
  (await request("/api/daily-streak/ack-reset", { method: "POST", body: {} }))
    .data;

// Only an optional `day` hint is sent; the server derives the real day and ignores any amounts.
// A fresh Idempotency-Key per user click makes accidental retries safe.
export const claimStreak = async (day) =>
  (
    await request("/api/daily-streak/claim", {
      method: "POST",
      body: { day },
      headers: {
        "Idempotency-Key":
          globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      },
    })
  ).data;
