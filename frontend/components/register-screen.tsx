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
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { register, googleLogin } from "@/services/authApi";
import { useAuth } from "@/components/auth-provider";
import styles from "./login-screen.module.css";

export function RegisterScreen() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { setSession } = useAuth();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Valid email required");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    setLoading(true);
    try {
      const result = await register(name.trim(), email, password);
      setSession({ token: result.token, email: result.user.email });
      navigate("/daily-streak");
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Unable to register. Please try again.",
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
            <span className={styles.logo}>
              <img src="/icon.svg" alt="VR Logo" width="26" height="26" />
              <b>VR</b>
            </span>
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
            <span className={styles.logo}>
              <img src="/icon.svg" alt="VR Logo" width="26" height="26" />
              <b>VR</b>
            </span>
            <span>
              VELoop <em>Rewards</em>
            </span>
          </div>
          <div className={styles.formCard}>
            <div className={styles.formHeading}>
              <span className={styles.formMark}>
                <img src="/assets/Flame.png" alt="" width={24} height={24} />
              </span>
              <p className={styles.eyebrow}>CREATE YOUR ACCOUNT</p>
              <h2>Welcome</h2>
              <p>Join the daily rewards club</p>
            </div>
            {error && (
              <div className={styles.errorBanner} role="alert">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} noValidate>
              <label className={styles.fieldLabel} htmlFor="name">
                Name
              </label>
              <div className={styles.inputWrap}>
                <ShieldCheck size={18} />
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </div>
              <label className={styles.fieldLabel} htmlFor="email">
                Email
              </label>
              <div className={styles.inputWrap}>
                <Mail size={18} />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
              <label className={styles.fieldLabel} htmlFor="password">
                Password
              </label>
              <div className={styles.inputWrap}>
                <LockKeyhole size={18} />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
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
              <div className={styles.forgotRow}>
                <Link to="/login">Already have an account? Log in</Link>
              </div>
              <button
                className={styles.submitButton}
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className={styles.spinner} /> Creating…
                  </>
                ) : (
                  <>
                    Create account <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

            <div className={styles.orContainer}>
              <div className={styles.orDivider}>OR</div>
            </div>

            <div style={{ display: "flex", justifyContent: "center" }}>
              <GoogleLogin
                onSuccess={(response) =>
                  handleGoogleSuccess(response.credential)
                }
                onError={() => setError("Google sign-in failed.")}
                text="signup_with"
                shape="pill"
              />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
