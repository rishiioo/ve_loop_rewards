"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock3,
  Gem,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { claimStreak, getStreak, getStatus } from "@/services/streakApi";
import { useAuth } from "./auth-provider";
import styles from "./streak-screen.module.css";

type Reward = {
  amount: number;
  currency: string;
  title: string;
  subtitle: string;
  assetType: string;
};

type RewardItem = {
  day: number;
  status: string;
  badge: string | null;
  isUltimate: boolean;
  reward: Reward;
};

type StreakData = {
  serverTime: string;
  walletBalance: number;
  streak: {
    currentStreak: number;
    currentDay: number;
    checkedIn: number;
    totalRewards: number;
    canClaim: boolean;
    status: string;
    nextClaimAt: string | null;
    wasReset: boolean;
  };
  nextReward: { day: number; amount: number; currency: string; title: string; subtitle: string } | null;
  ultimateReward: {
    day: number;
    amount: number;
    currency: string;
    title: string;
    subtitle: string;
  } | null;
  rewards: RewardItem[];
};

/* The backend only sends an asset *type*; the picture itself lives here. */
const ASSETS: Record<string, string> = {
  coin: "/assets/VEs_Coin.png",
  gift: "/assets/Day-4.png",
  "gift-card": "/assets/Day-5.png",
  crown: "/assets/Day-7.png",
};

function getNextRewardIconSrc(nextReward: StreakData["nextReward"], rewards: RewardItem[]): string {
  if (!nextReward) return ASSETS.coin;

  const rewardItem = rewards.find((r) => r.day === nextReward.day);
  if (!rewardItem) return ASSETS.coin;

  const { assetType } = rewardItem.reward;

  if (assetType === "coin") return ASSETS.coin;
  if (assetType === "crown" || nextReward.day === 7) return ASSETS.crown;

  // gift or gift-card → Day-5.png (gift card)
  return ASSETS["gift-card"] || ASSETS.gift;
}

const ERROR_MESSAGES: Record<string, string> = {
  ALREADY_CLAIMED: "This reward has already been claimed.",
  NOT_YET_AVAILABLE: "Your next reward is not available yet.",
  STILL_LOCKED: "Your next reward is not available yet.",
  STREAK_RESET: "Your streak has been reset. Start again from Day 1.",
  INVALID_DAY: "That reward is not available yet. Refreshing your streak...",
  RATE_LIMITED: "Too many attempts. Please slow down and try again.",
};

const AUTH_CODES = ["UNAUTHENTICATED", "INVALID_TOKEN", "TOKEN_EXPIRED"];

const pad = (n: number) => String(n).padStart(2, "0");
const formatClock = (secs: number) =>
  `${pad(Math.floor(secs / 3600))}:${pad(Math.floor((secs % 3600) / 60))}:${pad(secs % 60)}`;

function BrandMark() {
  return (
    <span className={styles.brandMark}>
      <ShieldCheck size={22} /> <b>VR</b>
    </span>
  );
}

function Artwork({ type }: { type: string }) {
  const src = ASSETS[type] || ASSETS.coin;
  const float = type === "gift" || type === "crown";
  return (
    <div
      className={`${styles.artwork} ${float ? styles.artworkFloat : ""}`}
      data-type={type}
      aria-hidden="true"
    >
      <img src={src} alt="" loading="lazy" draggable={false} />
    </div>
  );
}

function Amount({ reward }: { reward: Reward }) {
  return reward.currency === "INR" ? (
    <span aria-label={`${reward.amount} rupees`}>₹{reward.amount}</span>
  ) : (
    <span>+{reward.amount}</span>
  );
}

export function StreakScreen() {
  const navigate = useNavigate();
  const { session, ready, logout } = useAuth();
  const { data, error, isLoading, mutate } = useSWR<StreakData>(
    session ? ["daily-streak", session.token] : null,
    async () => (await getStreak()) as unknown as StreakData,
    { revalidateOnFocus: true, shouldRetryOnError: false },
  );
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [success, setSuccess] = useState<RewardItem | null>(null);
  const [friendlyError, setFriendlyError] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const refreshedFor = useRef<string | null>(null);

  /* Offset between the server clock and this device: changing the phone clock changes nothing. */
  const clockOffset = useMemo(
    () => (data ? new Date(data.serverTime).getTime() - Date.now() : 0),
    [data?.serverTime],
  );

  useEffect(() => {
    if (ready && !session) navigate("/login", { replace: true });
  }, [ready, session, navigate]);

  useEffect(() => {
    const code = (error as { code?: string } | undefined)?.code;
    if (code && AUTH_CODES.includes(code)) logout();
  }, [error, logout]);

  /* Visual countdown to the server-provided nextClaimAt. */
  const nextClaimAt = data?.streak.nextClaimAt ?? null;
  useEffect(() => {
    if (!nextClaimAt) {
      setRemaining(null);
      return;
    }
    const update = () =>
      setRemaining(
        Math.max(
          0,
          Math.floor((new Date(nextClaimAt).getTime() - (Date.now() + clockOffset)) / 1000),
        ),
      );
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [nextClaimAt, clockOffset]);

  /* Timer reached zero: ask the backend. Never unlock locally. */
  useEffect(() => {
    if (remaining === 0 && nextClaimAt && refreshedFor.current !== nextClaimAt) {
      refreshedFor.current = nextClaimAt;
      void (async () => {
        try {
          await getStatus();
          void mutate((await getStreak()) as unknown as StreakData, { revalidate: false });
        } catch {
          void mutate();
        }
      })();
    }
  }, [remaining, nextClaimAt, mutate]);

  async function handleClaim(item: RewardItem) {
    if (claiming) return;
    setClaiming(true);
    setClaimOpen(true);
    setFriendlyError("");
    const demoDelay = new Promise((resolve) => window.setTimeout(resolve, 2000));
    const claimCall = claimStreak(item.day).then(
      () => null,
      (err: unknown) => err,
    );
    const [failure] = await Promise.all([claimCall, demoDelay]);
    setClaimOpen(false);
    try {
      if (failure) throw failure;
      await mutate((await getStreak()) as unknown as StreakData, { revalidate: false });
      setSuccess(item);
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      if (AUTH_CODES.includes(code)) {
        logout();
        navigate("/login", { replace: true });
        return;
      }
      setFriendlyError(ERROR_MESSAGES[code] || "Unable to process your reward. Please try again.");
      await mutate();
    } finally {
      setClaiming(false);
    }
  }

  if (!ready || !session) return <LoadingScreen />;
  if (isLoading) return <Skeleton />;
  if (error || !data)
    return (
      <main className={styles.loaderScreen}>
        <div className={styles.loadError}>
          <img src="/assets/Trust.png" alt="" width="90" height="90" />
          <p>We couldn&apos;t load your streak.</p>
          <button onClick={() => mutate()}>
            <RotateCcw size={15} /> Retry
          </button>
        </div>
      </main>
    );

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <button className={styles.backButton} onClick={() => navigate(-1)} aria-label="Go back">
            <ArrowLeft size={19} />
          </button>
          <h1>
            Daily Streak <img src="/assets/Flame.png" alt="" className={styles.titleFlame} width="22" height="22" />
          </h1>
          <div className={styles.wallet} aria-label={`Wallet balance ${data.walletBalance}`}>
            <Gem size={16} fill="currentColor" />
            <span>{data.walletBalance}</span>
          </div>
        </header>

        <section className={styles.hero}>
          <img
            src="/assets/Mobile_Hero.png"
            alt="Login daily and earn bigger rewards. Maintain your streak and unlock exciting rewards every day."
            className={styles.banner}
            loading="eager"
            width="1600"
            height="400"
          />
        </section>

        <section className={styles.mainPanel}>
          {data.streak.wasReset && (
            <div className={styles.resetBanner} role="status" aria-live="polite">
              <AlertTriangle size={16} />
              <span>Your streak was reset. Start again from Day 1.</span>
            </div>
          )}
          {friendlyError && (
            <div className={styles.messageBanner} role="alert">
              {friendlyError}
              <button
                onClick={() => {
                  setFriendlyError("");
                  void mutate();
                }}
              >
                <RotateCcw size={15} /> Retry
              </button>
            </div>
          )}

          <div className={styles.panelTop}>
            <div className={styles.streakPill}>
              <img src="/assets/Flame.png" alt="" width="22" height="22" />
              {data.streak.currentStreak} Day Streak
            </div>
            <button className={styles.calendarButton} onClick={() => setCalendarOpen(true)}>
              <img src="/assets/Stay_Active.png" alt="" className={styles.btnArt} draggable={false} /> Streak Calendar <ChevronRight size={14} />
            </button>
          </div>

          <div className={styles.summaryRow}>
            <div className={styles.stats}>
              <article className={styles.statTile}>
                <span className={`${styles.statIcon} ${styles.purpleIcon}`}>
                  <img src="/assets/VEs_Coin.png" alt="" className={styles.statArt} draggable={false} />
                </span>
                <div>
                  <small>Total VEs Earned</small>
                  <b>{data.streak.totalRewards}</b>
                  <div className={styles.tooltip}>
                    <span className={styles.tooltipText}>+info</span>
                    <span className={styles.tooltipContent}>
                      VEs earned from claimed streak rewards this cycle. Gift Card days pay ₹ to your INR balance, not VEs.
                    </span>
                  </div>
                </div>
              </article>
              <article className={styles.statTile}>
                <span className={`${styles.statIcon} ${styles.greenIcon}`}>
                  <img src="/assets/Flame.png" alt="" className={styles.statArt} draggable={false} />
                </span>
                <div>
                  <small>Checked In</small>
                  <b>{data.streak.checkedIn}</b>
                </div>
              </article>
              <article className={styles.statTile}>
                <span className={`${styles.statIcon} ${styles.goldIcon}`}>
                  <img src={getNextRewardIconSrc(data.nextReward, data.rewards)} alt="" className={styles.statArt} draggable={false} />
                </span>
                <div>
                  <small>Next Reward</small>
                  <b className={styles.nextAmount}>
                    {data.nextReward ? (
                      data.nextReward.currency === "INR" ? (
                        <>₹{data.nextReward.amount}</>
                      ) : (
                        <>
                          +{data.nextReward.amount} <small>VEs</small>
                        </>
                      )
                    ) : (
                      "—"
                    )}
                  </b>
                </div>
              </article>
            </div>

            
          </div>

          <div className={styles.comeBack}>
            {data.streak.status === "COMPLETED" ? (
              <>
                <Sparkles /> <span>Congratulations! You&apos;ve completed the 7-day streak! A new cycle starts after the next unlock.</span> <Sparkles />
              </>
            ) : data.streak.canClaim ? (
              <>
                <Sparkles /> <span>Claim today&apos;s reward to continue your streak!</span> <Sparkles />
              </>
            ) : (
              <>
                <Sparkles /> <span>Day {data.streak.checkedIn} claimed! Come back tomorrow for your next reward{data.nextReward ? ` (${data.nextReward.currency === "INR" ? `₹${data.nextReward.amount} ${data.nextReward.subtitle}` : `+${data.nextReward.amount} VEs`})` : ""}.</span> <Sparkles />
              </>
            )}
          </div>

          <section className={styles.giftCardInfo}>
            <h3>How Amazon Gift Cards Work</h3>
            <div className={styles.infoGrid}>
              <article>
                <Sparkles /> <b>Complete the Streak</b>
                <p>Earn your streak by logging in daily and claiming each day's reward.</p>
              </article>
              <article>
                <Sparkles /> <b>Eligibility</b>
                <p>Available to all verified users who maintain a daily login streak.</p>
              </article>
              <article>
                <Sparkles /> <b>Delivery</b>
                <p>Gift cards are delivered within 24-48 hours after streak completion.</p>
              </article>
            </div>
          </section>

          <div className={styles.rewardGrid}>
            {data.rewards.map((item) => {
              const isCountdown =
                item.status === "LOCKED" &&
                item.day === data.streak.currentDay &&
                remaining !== null &&
                remaining > 0;
              const cardClass = [
                styles.rewardCard,
                styles[`status${item.status}`],
                item.isUltimate ? styles.vipCard : "",
              ].join(" ");
              return (
                <article
                  key={item.day}
                  className={cardClass}
                >
                  <div className={styles.cardTop}>
                    <span className={styles.dayPill}>Day {item.day}</span>
                    {item.badge &&
                      item.badge !== "Coin" &&
                      item.badge !== "Coins" &&
                      item.status !== "TODAY" &&
                      item.status !== "CLAIMED" && (
                      <span className={styles.badge}>{item.badge}</span>
                    )}
                    {item.status === "CLAIMED" && (
                      <span className={styles.claimedBadge}>
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}
                    {item.status === "TODAY" && <span className={styles.todayTab}>Today</span>}
                  </div>

                  <Artwork type={item.reward.assetType} />

                  <h3>{item.reward.title}</h3>
                  <strong className={styles.rewardAmount}>
                    <Amount reward={item.reward} />
                  </strong>
                  <p>
                    {item.reward.currency === "INR"
                      ? item.reward.subtitle
                      : `${item.reward.amount} VEs`}
                  </p>

                  <div className={styles.cardAction}>
                    {item.status === "TODAY" ? (
                      <button
                        className={styles.claimButton}
                        disabled={claiming}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          handleClaim(item);
                        }}
                      >
                        Claim
                      </button>
                    ) : item.status === "CLAIMED" ? (
                      <span className={`${styles.stateChip} ${styles.chipDone}`}>
                        <CheckCircle2 size={13} /> Claimed
                      </span>
                    ) : item.status === "MISSED" ? (
                      <span className={`${styles.stateChip} ${styles.chipMissed}`}>
                        <X size={13} /> Missed
                      </span>
                    ) : isCountdown ? (
                      <div className={`${styles.stateChip} ${styles.chipTimer}`} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span>Next reward unlocks in</span>
                        <Clock3 size={12} /> {formatClock(remaining!)}
                        <span className={styles.exactTime}>(at {new Date(nextClaimAt!).toLocaleTimeString()})</span>
                      </div>
                    ) : (
                      <span className={styles.stateChip}>
                        <img src="/assets/Lock-3d.svg" alt="" className={styles.lockMini} draggable={false} /> Locked
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <section className={styles.whyPanel}>
            <h2>
              <Sparkles /> Why Maintain Your Streak? <Sparkles />
            </h2>
            <div className={styles.benefitsGrid}>
              <article>
                <img src="/assets/Stay_Active.png" alt="" />
                <b>Stay Active</b>
                <p>Keep your streak alive &amp; earn more!</p>
              </article>
              <article>
                <img src="/assets/Bigger_Streak.png" alt="" />
                <b>Bigger Streak</b>
                <p>More consecutive logins, bigger rewards!</p>
              </article>
              <article>
                <img src="/assets/Exclusive-reward.png" alt="" />
                <b>Exclusive Rewards</b>
                <p>Get coins, gift cards &amp; special bonuses!</p>
              </article>
              <article>
                <img src="/assets/Trust.png" alt="" />
                <b>Don&apos;t Miss Out</b>
                <p>Come back every day &amp; unlock all rewards!</p>
              </article>
            </div>
          </section>

          <footer className={styles.trustStrip}>
            <span className={styles.trustBadge}>
              <BrandMark />
            </span>
            <div>
              <b>
                Official rewards only on <strong>VeloopRewards.in</strong>
              </b>
              <small>Stay active, stay rewarded!</small>
            </div>
            <ChevronRight className={styles.trustChevron} />
          </footer>
        </section>

        {calendarOpen && (
          <div className={styles.overlay} onClick={() => setCalendarOpen(false)}>
            <section
              className={styles.calendarModal}
              role="dialog"
              aria-modal="true"
              aria-labelledby="calendar-title"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className={styles.closeButton}
                onClick={() => setCalendarOpen(false)}
                aria-label="Close calendar"
              >
                <X />
              </button>
              <div className={styles.modalHeading}>
                <img src="/assets/Stay_Active.png" alt="" width="74" height="74" />
                <h2 id="calendar-title">Streak Calendar</h2>
                <p>Your reward journey, one day at a time.</p>
              </div>
              <div className={styles.calendarDays}>
                {data.rewards.map((item) => (
                  <div
                    key={item.day}
                    className={`${styles.calendarDay} ${styles[`calendar${item.status}`] || ""}`}
                  >
                    <span>Day {item.day}</span>
                    {item.status === "CLAIMED" ? (
                      <CheckCircle2 />
                    ) : item.status === "TODAY" ? (
                      <img src="/assets/Flame.png" alt="" width="24" height="24" />
                    ) : item.status === "MISSED" ? (
                      <X />
                    ) : (
                      <Circle />
                    )}
                    <small>
                      {item.status === "TODAY"
                        ? "Today"
                        : item.status === "CLAIMED"
                          ? "Claimed"
                          : item.status === "MISSED"
                            ? "Missed"
                            : "Locked"}
                    </small>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* CPA demo state: visual only. The backend grants the reward. */}
        {claimOpen && (
          <div className={styles.overlay}>
            <section
              className={styles.claimModal}
              role="dialog"
              aria-modal="true"
              aria-labelledby="claim-title"
            >
              <img className={styles.claimArt} src="/assets/Exclusive-reward.png" alt="" width="140" height="140" />
              <p>ONE QUICK STEP</p>
              <h2 id="claim-title">Preparing your reward...</h2>
              <div className={styles.adBox}>
                <span>ADVERTISEMENT</span>
                <div>
                  <Sparkles />
                  <b>Reward Verification</b>
                </div>
              </div>
              <div className={styles.progressTrack}>
                <span />
              </div>
              <small>Please wait. This helps us keep rewards fair for everyone.</small>
            </section>
          </div>
        )}

        {success && (
          <div className={styles.overlay} onClick={() => setSuccess(null)}>
            <section
              className={`${styles.claimModal} ${styles.successModal}`}
              role="dialog"
              aria-modal="true"
              aria-labelledby="success-title"
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.successGlow} />
              <img
                className={styles.successArt}
                src={ASSETS[success.reward.assetType] || ASSETS.coin}
                alt=""
                width="170"
                height="170"
              />
              <p>DAY {success.day} COMPLETE</p>
              <h2 id="success-title">Reward claimed!</h2>
              <strong className={styles.successAmount}>
                <Amount reward={success.reward} />
                {success.reward.currency !== "INR" && <small> VEs</small>}
              </strong>
              {success.reward.currency === "INR" && <small>{success.reward.subtitle}</small>}
              <button className={styles.claimButton} onClick={() => setSuccess(null)} autoFocus>
                Awesome
              </button>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

function LoadingScreen() {
  return (
    <main className={styles.loaderScreen}>
      <img className={styles.loaderCoin} src="/assets/VEs_Coin.png" alt="" width="110" height="110" />
      <div className={styles.loaderBrand}>
        <BrandMark /> <span>VELoop <b>Rewards</b></span>
      </div>
      <div className={styles.loaderSpinner} />
      <p>Loading your streak...</p>
    </main>
  );
}

function Skeleton() {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.skeletonHeader} />
        <div className={styles.skeletonHero} />
        <div className={styles.skeletonPanel}>
          <div className={styles.skeletonStats}>
            <i /> <i /> <i />
          </div>
          <i className={styles.skeletonUltimate} />
          <div className={styles.skeletonCards}>
            {Array.from({ length: 7 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <i className={styles.skeletonWhy} />
        </div>
      </div>
    </main>
  );
}