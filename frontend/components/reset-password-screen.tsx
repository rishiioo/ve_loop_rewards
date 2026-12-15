"use client";

import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  LockKeyhole,
  Loader2,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Mail,
} from "lucide-react";
import { resetPassword } from "@/services/authApi";
import styles from "./login-screen.module.css";

export function ResetPasswordScreen() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!token) {
      setError("No reset token provided. Please request a new reset link.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, newPassword);
      setSuccess(true);
      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 2000);
    } catch (err: any) {
      const message =
        err?.code === "INVALID_TOKEN"
          ? "Invalid or expired reset link. Please request a new one."
          : err?.message || "Unable to reset password. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <main className={styles.loginPage}>
        <div className={styles.loginShell}>
          <section className={styles.heroSide} aria-label="VELoop Rewards welcome">
            <div className={styles.brand}>
              <span>VELoop <em>Rewards</em></span>
            </div>
            <div className={styles.heroCopy}>
              <span className={styles.eyebrow}>
                <CheckCircle2 size={14} /> WELCOME BACK
              </span>
              <h1>
                Password reset.<br />
                <span>All done.</span>
              </h1>
              <p>
                Your password has been reset successfully. You’re being
                redirected to log in.
              </p>
            </div>
            <div className={styles.artStage} aria-hidden="true">
              <div className={styles.artGlow} />
              <img
                src="/assets/VEs_Coin.png"
                alt=""
                className={`${styles.floatArt} ${styles.artCoin}`}
                draggable={false}
              />
              <img
                src="/assets/Day-4.png"
                alt=""
                className={`${styles.floatArt} ${styles.artGift}`}
                draggable={false}
              />
              <img
                src="/assets/Day-7.png"
                alt=""
                className={`${styles.floatArt} ${styles.artCrown}`}
                draggable={false}
              />
              <div className={styles.artCaption}>
                <img src="/assets/Flame.png" alt="" /> Your streak awaits
              </div>
            </div>
            <div className={styles.heroFooter}>
              A little consistency goes a long way.
            </div>
          </section>
          <section className={styles.formSide}>
            <div className={styles.mobileBrand}>
              <span>VELoop <em>Rewards</em></span>
            </div>
            <div className={styles.formCard}>
              <div className={styles.formHeading}>
                <span className={`${styles.formMark} ${styles.successMark}`}>
                  <CheckCircle2 size={24} fill="currentColor" />
                </span>
                <h2>Password reset</h2>
                <p>Your password has been reset. Redirecting to login…</p>
              </div>
              <div
                className={styles.successBanner}
                role="status"
                style={{
                  background: "rgba(34, 197, 94, 0.1)",
                  borderColor: "rgba(34, 197, 94, 0.3)",
                }}
              >
                <span style={{ color: "#4ade80" }}>
                  Your password has been reset successfully.
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>
    );
  }

  if (!token) {
    return (
      <main className={styles.loginPage}>
        <div className={styles.loginShell}>
          <section className={styles.heroSide} aria-label="VELoop Rewards welcome">
            <div className={styles.brand}>
              <span>VELoop <em>Rewards</em></span>
            </div>
            <div className={styles.heroCopy}>
              <span className={styles.eyebrow}>
                <Sparkles size={14} /> YOUR DAILY REWARDS CLUB
              </span>
              <h1>Reset link needed.<br /><span>Start here.</span></h1>
              <p>
                No reset token was found. Request a new password reset link and
                we’ll send one to your email.
              </p>
            </div>
            <div className={styles.artStage} aria-hidden="true">
              <div className={styles.artGlow} />
              <img
                src="/assets/VEs_Coin.png"
                alt=""
                className={`${styles.floatArt} ${styles.artCoin}`}
                draggable={false}
              />
              <img
                src="/assets/Day-4.png"
                alt=""
                className={`${styles.floatArt} ${styles.artGift}`}
                draggable={false}
              />
              <img
                src="/assets/Day-7.png"
                alt=""
                className={`${styles.floatArt} ${styles.artCrown}`}
                draggable={false}
              />
              <div className={styles.artCaption}>
                <img src="/assets/Flame.png" alt="" /> Your streak awaits
              </div>
            </div>
            <div className={styles.heroFooter}>
              A little consistency goes a long way.
            </div>
          </section>
          <section className={styles.formSide}>
            <div className={styles.mobileBrand}>
              <span>VELoop <em>Rewards</em></span>
            </div>
            <div className={styles.formCard}>
              <div className={styles.formHeading}>
                <span className={styles.formMark}>
                  <LockKeyhole size={24} fill="currentColor" />
                </span>
                <h2>Reset your password</h2>
                <p>Request a new reset link to continue</p>
              </div>
              <div
                className={styles.errorBanner}
                role="alert"
                style={{ marginBottom: 20 }}
              >
                {error || "No reset token provided."}
              </div>
              <Link
                to="/forgot-password"
                className={styles.submitButton}
                style={{ textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                <Mail size={18} /> Request reset link
              </Link>
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.loginPage}>
      <div className={styles.loginShell}>
        <section className={styles.heroSide} aria-label="VELoop Rewards welcome">
          <div className={styles.brand}>
            <span>VELoop <em>Rewards</em></span>
          </div>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>
              <Sparkles size={14} /> YOUR DAILY REWARDS CLUB
            </span>
            <h1>
              Reset your password.<br />
              <span>Choose something new.</span>
            </h1>
            <p>
              Enter a new password for your account and confirm it below.
            </p>
          </div>
          <div className={styles.artStage} aria-hidden="true">
            <div className={styles.artGlow} />
            <img
              src="/assets/VEs_Coin.png"
              alt=""
              className={`${styles.floatArt} ${styles.artCoin}`}
              draggable={false}
            />
            <img
              src="/assets/Day-4.png"
              alt=""
              className={`${styles.floatArt} ${styles.artGift}`}
              draggable={false}
            />
            <img
              src="/assets/Day-7.png"
              alt=""
              className={`${styles.floatArt} ${styles.artCrown}`}
              draggable={false}
            />
            <div className={styles.artCaption}>
              <img src="/assets/Flame.png" alt="" /> Your streak awaits
            </div>
          </div>
          <div className={styles.heroFooter}>
            A little consistency goes a long way.
          </div>
        </section>
        <section className={styles.formSide}>
          <div className={styles.mobileBrand}>
            <span>VELoop <em>Rewards</em></span>
          </div>
          <div className={styles.formCard}>
            <div className={styles.formHeading}>
              <span className={styles.formMark}>
                <LockKeyhole size={24} fill="currentColor" />
              </span>
              <h2>Reset your password</h2>
              <p>Enter a new password for your account</p>
            </div>

            {error && (
              <div className={styles.errorBanner} role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className={styles.resetActions}>
                <div
                  className={`${styles.inputWrap} ${error ? styles.invalid : ""}`}
                >
                  <LockKeyhole size={18} />
                  <input
                    id="new-password"
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="New password"
                    minLength={6}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    required
                  />
                  <button
                    className={styles.eyeButton}
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                  >
                    {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <div className={styles.inputWrap}>
                  <LockKeyhole size={18} />
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Confirm password"
                    minLength={6}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                  />
                  <button
                    className={styles.eyeButton}
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              {error && <span className={styles.fieldError}>{error}</span>}
              <button
                className={styles.submitButton}
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 size={18} /> Resetting…
                  </>
                ) : (
                  <>
                    Reset Password <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

            <div className={styles.createAccount} style={{ marginTop: "20px" }}>
              <p>
                Remember your password? <Link to="/login">Log in</Link>
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
