export async function getStreak(token) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/daily-streak`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.message || "FETCH_FAILED")
  }
  return res.json()
}

export async function getStatus(token) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/daily-streak/status`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.message || "FETCH_FAILED")
  }
  return res.json()
}

export async function claimStreak(token, day) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/daily-streak/claim`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ day }),
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.message || "CLAIM_FAILED")
  }
  return res.json()
}

export async function getHistory(token) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/daily-streak/history`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.message || "FETCH_FAILED")
  }
  return res.json()
}
