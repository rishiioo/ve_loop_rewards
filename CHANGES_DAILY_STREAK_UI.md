# Daily Streak UI redesign (frontend only)

Changed files
- frontend/components/streak-screen.tsx (rewritten UI; same API calls, SWR, auth handling, server-time countdown)
- frontend/components/streak-screen.module.css (new design: dark + purple + gold + green)
- frontend/app/layout.tsx (Plus Jakarta Sans font link)
- frontend/public/assets/Mobile_Hero.png (banner, added)

Asset mapping (public/assets)
- VEs_Coin = coin rewards, Day-4 = gift reward, Day-5 = Amazon card, Day-7 = crown (Day 7 card)
- Top_right = Ultimate Reward podium, Mobile_Hero = top banner, Flame = streak flame
- Stay_Active / Bigger_Streak / Exclusive-reward / Trust = "Why Maintain Your Streak?" icons

Not changed: backend, streakApi.js, apiClient.js, auth. All values still come from the API.
If you have the original Mobile_Hero.png from the Drive folder, replace the one added here.
