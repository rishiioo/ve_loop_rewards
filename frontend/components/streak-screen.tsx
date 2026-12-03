"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Flame,
  Gem,
  Gift,
  LockKeyhole,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  X,
  Circle,
  Clock3,
} from "lucide-react";
import { claimStreak, getStreak, getStatus } from "@/services/streakApi";
import { useAuth } from "./auth-provider";
import styles from "./streak-screen.module.css";

type RewardItem = {
  day: number;
  status: string;
  badge: string | null;
  isUltimate: boolean;
  reward: {
    amount: number;
    currency: string;
    title: string;
    subtitle: string;
    assetType: string;
  };
};

type StreakData = {
  serverTime: string;
  walletBalance: number;
  streak: {
    currentStreak: number;
    currentDay: number;
    checkedIn: number;
    totalRewards: number;
    status: string;
    nextClaimAt: string | null;
    wasReset: boolean;
  };
  nextReward: {
    day: number;
    amount: number;
    currency: string;
    title: string;
  } | null;
  ultimateReward: {
    day: number;
    amount: number;
    currency: string;
    title: string;
    subtitle: string;
  } | null;
  rewards: RewardItem[];
};

function BrandMark() {
  return (
    <span className={styles.brandMark}>
      <ShieldCheck size={22} /> <b>VR</b>
    </span>
  );
}

function Artwork({ type, large = false }: { type: string; large?: boolean }) {
  const assetType = ["coin", "gift", "gift-card", "crown"].includes(type)
    ? type
    : "coin";
  return (
    <div
      className={`${styles.artwork} ${large ? styles.artworkLarge : ""}`}
      aria-hidden="true"
    >
      <img src={`/assets/reward-${assetType}.svg`} alt="" />
    </div>
  );
}

function RupeeAmount({ amount }: { amount: number }) {
  return (
    <span className={styles.currencyValue} aria-label={`₹${amount}`}>
      <svg viewBox="0 0 16 18" aria-hidden="true">
        <path d="M2 2h11M2 6h11M2 2h4a3 3 0 0 1 0 6H2l8 8" />
      </svg>
      <span>{amount}</span>
    </span>
  );
}

function RewardAmount({ item }: { item: RewardItem }) {
  return item.reward.currency === "INR" ? (
    <RupeeAmount amount={item.reward.amount} />
  ) : (
    <>&gt;+{item.reward.amount}</>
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
  const [friendlyError, setFriendlyError] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const refreshedFor = useRef<string | null>(null);
  const remainingRef = useRef<number | null>(null);
  const clockOffset = useMemo(
    () => (data ? new Date(data.serverTime).getTime() - Date.now() : 0),
    [data?.serverTime],
  );

  useEffect(() => {
    if (ready && !session) navigate("/login", { replace: true });
  }, [ready, session, navigate]);
  useEffect(() => {
    const code = (error as { code?: string } | undefined)?.code;
    if (
      code === "UNAUTHENTICATED" ||
      code === "INVALID_TOKEN" ||
      code === "TOKEN_EXPIRED"
    ) {
      logout();
    }
  }, [error, logout]);
  useEffect(() => {
    if (!data?.streak.nextClaimAt) return;
    const update = () =>
      setRemaining(
        Math.max(
          0,
          Math.floor(
            (new Date(data.streak.nextClaimAt!).getTime() -
              (Date.now() + clockOffset)) /
              1000,
          ),
        ),
      );
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [data?.streak.nextClaimAt, clockOffset]);

  useEffect(() => {
    const claimAt = data?.streak.nextClaimAt;
    if (remaining === 0 && claimAt && refreshedFor.current !== claimAt) {
      refreshedFor.current = claimAt;
      void (async () => {
        try {
          const status = await getStatus();
          void mutate(await getStreak());
        } catch (e) {
          void mutate();
        }
      })();
    }
  }, [remaining, data?.streak.nextClaimAt, refreshedFor.current, mutate]);
  useEffect(() => {
    const claimAt = data?.streak.nextClaimAt;
    if (remaining === 0 && claimAt && refreshedFor.current !== claimAt) {
      refreshedFor.current = claimAt;
      void mutate();
    }
  }, [remaining, data?.streak.nextClaimAt, mutate]);

  async function handleClaim(day: number) {
    if (claiming) return;
    setClaiming(true);
    setClaimOpen(true);
    setFriendlyError("");
    const demoDelay = new Promise((resolve) =>
      window.setTimeout(resolve, 1900),
    );
    const claimCall = claimStreak(day).then(
      () => null,
      (err: unknown) => err,
    );
    const [failure] = await Promise.all([claimCall, demoDelay]);
    setClaimOpen(false);
    try {
      if (failure) throw failure;
      await mutate((await getStreak()) as unknown as StreakData, {
        revalidate: false,
      });
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      if (
        code === "UNAUTHENTICATED" ||
        code === "INVALID_TOKEN" ||
        code === "TOKEN_EXPIRED"
      ) {
        logout();
        navigate("/login", { replace: true });
        return;
      }
      const messages: Record<string, string> = {
        ALREADY_CLAIMED: "This reward has already been claimed.",
        NOT_YET_AVAILABLE: "Your next reward is not available yet.",
        STILL_LOCKED: "Your next reward is not available yet.",
        STREAK_RESET: "Your streak has been reset. Start again from Day 1.",
        INVALID_DAY:
          "That reward is not available yet. Refreshing your streak...",
        RATE_LIMITED: "Too many attempts. Please slow down and try again.",
      };
      setFriendlyError(
        messages[code] || "Unable to process your reward. Please try again.",
      );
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
          <p>We couldn't load your streak.</p>
          <button onClick={() => mutate()}>
            <RotateCcw size={15} /> Retry
          </button>
        </div>
      </main>
    );

  // Determine each reward's display status and actionability
  const rewardStates = useMemo(() => {
    if (!data?.rewards) return [];
    return data.rewards.map((item) => {
      const isUltimate = item.isUltimate;
      let displayStatus = item.status;
      let actionLabel = "";
      let actionIcon = "";
      let isDisabled = false;

      if (item.status === "CLAIMED") {
        actionLabel = "Claimed";
        actionIcon = "done";
      } else if (item.status === "TODAY") {
        actionLabel = "Claim Now";
        actionIcon = "play";
      } else if (item.status === "LOCKED") {
        const isCurrentDay = item.day === data?.streak.currentDay;
        if (remainingRef.current !== null && isCurrentDay) {
          actionLabel = "Locked";
          actionIcon = "clock";
          isDisabled = true;
        } else {
          actionLabel = "Locked";
          actionIcon = "lock";
          isDisabled = false;
        }
      } else if (item.status === "MISSED") {
        actionLabel = "Missed";
        actionIcon = "close";
      }

      return {
        ...item,
        displayStatus: item.status,
        actionLabel,
        actionIcon,
        isDisabled,
        isUltimate,
      };
    });
  }, [data, claiming, remaining]);

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <button
            className={styles.backButton}
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <ArrowLeft size={19} />
          </button>
          <h1>
            <Flame size={19} fill="currentColor" /> Daily Streak
          </h1>
          <div
            className={styles.wallet}
            aria-label={`Wallet balance ${data.walletBalance}`}
          >
            <Gem size={16} fill="currentColor" />
            <span>{data.walletBalance}</span>
          </div>
        </header>

        <section className={styles.hero}>
          <div className={styles.heroBanner}>
            <img
              src="/assets/Bigger_Streak.png"
              alt="Daily Streak banner"
              className={styles.banner}
            />
          </div>
          <div className={styles.heroText}>
            <p>Login Daily &amp; Earn Bigger Rewards!</p>
            <h2>Maintain your streak and unlock exciting rewards every day.</h2>
            <span>Come back tomorrow for more rewards!</span>
          </div>
          <div className={styles.heroIcons}>
            <div className={styles.crownIcon} aria-label="Ultimate reward" />
            <div className={styles.giftIcon} aria-label="Gift reward" />
          </div>
        </section>

        <section className={styles.mainPanel}>
          {data.streak.wasReset && (
            <div className={styles.resetBanner} role="status">
              Your streak was reset. Start again from Day 1.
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
                aria-label="Retry"
              >
                <RotateCcw size={15} /> Retry
              </button>
            </div>
          )}
          <div className={styles.panelTop}>
            <div className={styles.streakPill}>
              <Flame size={15} fill="currentColor" /> {data.streak.currentStreak} Day Streak
            </div>
            <button
              className={styles.calendarButton}
              onClick={() => setCalendarOpen(true)}
            >
              <CalendarDays size={15} /> Streak Calendar{" "}
              <ChevronRight size={14} />
            </button>
          </div>

          <div className={styles.summaryRow}>
            <div className={styles.stats}>
              <article className={styles.statTile}>
                <span className={styles.icon} />
                <div>
                  <small>Total Rewards</small>
                  <b>{data.streak.totalRewards}</b>
                </div>
              </article>
              <article className={styles.statTile}>
                <span className={`${styles.statIcon} ${styles.greenIcon}`}>
                  <Check />
                </span>
                <div>
                  <small>Checked In</small>
                  <b>{data.streak.checkedIn}</b>
                </div>
              </article>
              <article className={styles.statTile}>
                <span className={`${styles.statIcon} ${styles.goldIcon}`}>
                  <Star />
                </span>
                <div>
                  <small>Next Reward</small>
                  <b className={styles.nextAmount}>
                    {data.nextReward ? (
                      <>
                        +{data.nextReward.amount}{" "}
                        <small>
                          {data.nextReward.currency === "VES"
                            ? "VEs"
                            : data.nextReward.currency}
                        </small>
                      </>
                    ) : (
                      "—"
                    )}
                  </b>
                </div>
              </article>
            </div>

            {data.ultimateReward && (
              <article className={styles.ultimate}>
                <div className={styles.crown}>
                  <div className={styles.crownGlow} />
                  <Artwork type="crown" large />
                </div>
                <div className={styles.ultimateInfo}>
                  <span>{data.ultimateReward.title}</span>
                  <strong>
                    <RupeeAmount amount={data.ultimateReward.amount} />
                  </strong>
                  <small className={styles.amazonChip}>
                    <span>a</span>
                    {data.ultimateReward.subtitle}
                  </small>
                </div>
                <div className={styles.ultimateLock}>
                  <span>
                    <LockKeyhole />
                  </span>
                  <small>
                    Unlock on
                    <br />
                    <b>Day {data.ultimateReward.day}</b>
                  </small>
                </div>
              </article>
            )}
          </div>

          <div className={styles.comeBack}>
            <Sparkles /> <span>Come back tomorrow for more rewards!</span> <Sparkles />
          </div>

          <div className={styles.rewardGrid}>
            {data.rewards.map((item) => {
              const state = rewardStates.find((s) => s.day === item.day) || {
                displayStatus: item.status,
                action: null,
                actionLabel: "",
                actionIcon: "",
                isDisabled: false,
                isUltimate: item.isUltimate,
              };
              return (
                <article
                  key={item.day}
                  className={`${styles.rewardCard} ${state.displayStatus === "CLAIMED" ? styles.statusCLAIMED : state.displayStatus === "TODAY" ? styles.statusTODAY : state.displayStatus === "LOCKED" ? styles.statusLOCKED : styles.statusMISSED} ${item.isUltimate ? styles.vipCard : ""}`}
                >
                  <div className={styles.cardTop}>
                    <span className={styles.dayPill}>Day {item.day}</span>
                    {item.badge && (
                      <span className={styles.badge}>{item.badge}</span>
                    )}
                    {state.displayStatus === "CLAIMED" && (
                      <span className={styles.claimedBadge}>
                        <Check size={11} />
                      </span>
                    )}
                    {state.displayStatus === "TODAY" && (
                      <span className={styles.todayTab}>Today</span>
                    )}
                  </div>

                  <Artwork type={item.reward.assetType} />

                  <h3>{item.reward.title}</h3>
                  <strong className={styles.rewardAmount}>
                    <RewardAmount item={item} />
                  </strong>
                  <p>{item.reward.subtitle}</p>
                  <div className={styles.cardAction}>
                    {state.displayStatus === "TODAY" ? (
                      <button
                        disabled={claiming}
                        onClick={() => handleClaim(item.day)}
                      >
                        Claim Now <ChevronRight size={15} />
                      </button>
                    ) : state.actionIcon ? (
                      <span className={styles.actionIcon}>
                        {state.actionIcon === "done" && <CheckCircle2 size={13} />}
                        {state.actionIcon === "play" && <ChevronRight size={15} />}
                        {state.actionIcon === "clock" && <Clock3 size={12} />}
                        {state.actionIcon === "close" && <X size={13} />}
                        {state.actionIcon === "lock" && <LockKeyhole size={12} />}
                      </span>
                    ) : state.actionLabel ? (
                      <span className={styles.actionLabel}>
                        {state.actionLabel}
                      </span>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>

          <section className={styles.whyPanel}>
            <h2>
              <Sparkles />
              Why Maintain Your Streak?
              <Sparkles />
            </h2>
            <div className={styles.benefitsGrid}>
              <article>
                <span className={styles.purpleBenefit}>
                  <CalendarDays />
                </span>
                <b>Stay Active</b>
                <p>Keep your streak alive &amp; earn more!</p>
              </article>
              <article>
                <span className={styles.goldBenefit}>
                  <Star />
                </span>
                <b>Bigger Streak</b>
                <p>More consecutive logins, bigger rewards!</p>
              </article>
              <article>
                <span className={styles.purpleBenefit}>
                  <Gift />
                </span>
                <b>Exclusive Rewards</b>
                <p>Get coins, gift cards &amp; special bonuses!</p>
              </article>
              <article>
                <span className={styles.greenBenefit}>
                  <ShieldCheck />
                </span>
                <b>Don't Miss Out</b>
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

        {/* Calendar Modal */}
        {calendarOpen && data && (
          <div className={styles.calendarOverlay}>
            <section
              className={styles.calendarModal}
              role="dialog"
              aria-modal="true"
              aria-labelledby="calendar-title"
            >
              <button
                className={styles.closeButton}
                onClick={() => setCalendarOpen(false)}
                aria-label="Close calendar"
              >
                <X />
              </button>
              <div className={styles.modalHeading}>
                <CalendarDays />
                <h2 id="calendar-title">Streak Calendar</h2>
                <p>Your reward journey, one day at a time.</p>
              </div>
              <div className={styles.calendarDays}>
                {data.rewards.map((item) => (
                  <div
                    key={item.day}
                    className={`${styles.calendarDay} ${styles[`calendar${item.status}`]}`}
                  >
                    <span>Day {item.day}</span>
                    {item.status === "CLAIMED" ? (
                      <CheckCircle2 />
                    ) : item.status === "TODAY" ? (
                      <Flame />
                    ) : item.status === "MISSED" ? (
                      <X />
                    ) : item.status === "LOCKED" ? (
                      <Circle />
                    ) : (
                      <span />
                    )}
                    <small>
                      {item.status === "TODAY"
                        ? "Today"
                        : item.status === "CLAIMED"
                          ? "Claimed"
                          : item.status === "MISSED"
                            ? "Missed"
                            : item.status === "LOCKED"
                              ? "Locked"
                              : "Unknown"}
                    </small>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Claim Modal */}
        {claimOpen && (
          <div className={styles.overlay}>
            <section
              className={styles.claimModal}
              role="dialog"
              aria-modal="true"
              aria-labelledby="claim-title"
            >
              <div className={styles.claimShield}>
                <ShieldCheck />
              </div>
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
              <small>This helps us keep rewards fair for everyone.</small>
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
    </main>
  );
}