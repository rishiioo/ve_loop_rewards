export async function getWallet(token) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/wallet`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.message || "FETCH_FAILED")
  }
  return res.json()
}