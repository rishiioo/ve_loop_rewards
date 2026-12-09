"use client";

import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Sparkles,
} from "lucide-react";
import { login, googleLogin } from "@/services/authApi";
import { useAuth } from "./auth-provider";
import styles from "./login-screen.module.css";

export function LoginScreen() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const emailError =
    submitted && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ? "Enter a valid email address."
      : "";
  const passwordError =
    submitted && password.length < 6
      ? "Password must be at least 6 characters."
      : "";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6)
      return;
    setLoading(true);
    try {
      const result = await login(email, password);
      setSession({ token: result.token, email: result.user.email });
      navigate("/daily-streak");
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Unable to log in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  // Google gives us an ID token (credential). Our backend verifies it and returns OUR own JWT.
  async function handleGoogleSuccess(credential?: string) {
    setError("");
    if (!credential) {
      setError("Google sign-in failed.");
      return;
    }
    try {
      const result = await googleLogin(credential);
      setSession({ token: result.token, email: result.user.email });
      navigate("/daily-streak");
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Google sign-in failed.",
      );
    }
  }

  return (
    <main className={styles.loginPage}>
      <div className={styles.loginShell}>
        <section
          className={styles.heroSide}
          aria-label="VELoop Rewards welcome"
        >
          <div className={styles.brand}>
            <span>
              VELoop <em>Rewards</em>
            </span>
          </div>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>
              <Sparkles size={14} /> YOUR DAILY REWARDS CLUB
            </span>
            <h1>
              Small steps.
              <br />
              <span>Brighter rewards.</span>
            </h1>
            <p>
              Show up each day, build your streak, and unlock something worth
              celebrating.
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
              <img src="/assets/Flame.png" alt="" /> Your next reward is one day
              away
            </div>
          </div>
          <div className={styles.heroFooter}>
            A little consistency goes a long way.
          </div>
        </section>
        <section className={styles.formSide}>
          <div className={styles.mobileBrand}>
            <span>
              VELoop <em>Rewards</em>
            </span>
          </div>
          <div className={styles.formCard}>
            <div className={styles.formHeading}>
              <span className={styles.formMark}>
                <img src="/assets/Flame.png" alt="" width={24} height={24} />
              </span>
              <p className={styles.eyebrow}>GOOD TO HAVE YOU BACK</p>
              <h2>Welcome back</h2>
              <p>Log in to continue your daily streak</p>
            </div>
            {error && (
              <div className={styles.errorBanner} role="alert">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} noValidate>
              <label className={styles.fieldLabel} htmlFor="email">
                Email
              </label>
              <div
                className={`${styles.inputWrap} ${emailError ? styles.invalid : ""}`}
              >
                <Mail size={18} />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? "email-error" : undefined}
                />
              </div>
              {emailError && (
                <span className={styles.fieldError} id="email-error">
                  {emailError}
                </span>
              )}
              <label className={styles.fieldLabel} htmlFor="password">
                Password
              </label>
              <div
                className={`${styles.inputWrap} ${passwordError ? styles.invalid : ""}`}
              >
                <LockKeyhole size={18} />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={
                    passwordError ? "password-error" : undefined
                  }
                />
                <button
                  className={styles.eyeButton}
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {passwordError && (
                <span className={styles.fieldError} id="password-error">
                  {passwordError}
                </span>
              )}
              <div className={styles.forgotRow}>
                <a
                  href="/forgot-password"
                  className={styles.forgotLink}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate("/forgot-password");
                  }}
                >
                  Forgot password?
                </a>
              </div>
              <button
                className={styles.submitButton}
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className={styles.spinner} /> Logging in…
                  </>
                ) : (
                  <>
                    Log In <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

            <div className={styles.orContainer}>
              <div className={styles.orDivider}>OR</div>
            </div>

            <div className={styles.googleButtonWrap}>
              <GoogleLogin
                onSuccess={(response) =>
                  handleGoogleSuccess(response.credential)
                }
                onError={() => setError("Google sign-in failed.")}
                text="continue_with"
              />
            </div>

            <p className={styles.createAccount}>
              New here? <Link to="/register">Create account</Link>
            </p>
            <div className={styles.trust}>
              <img
                src="/assets/Lock-3d.svg"
                alt=""
                className={styles.trustArt}
                draggable={false}
              />
              <span>
                Official rewards only on <strong>VeloopRewards.in</strong>
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
