"use client";

import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Loader2 } from "lucide-react";
import { forgotPassword } from "@/services/authApi";
import styles from "./forgot-password-screen.module.css";

export function ForgotPasswordScreen() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      setLoading(false);
      return;
    }

    try {
      await forgotPassword(email);

      setSuccess(true);
      // Navigate to login after a short delay, or show a message
      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 3000);
    } catch (err: any) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process request. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.loginPage}>
      <div className={styles.loginShell}>
        <section className={styles.formSide}>
          <div className={styles.formCard}>
            <div className={styles.formHeading}>
              <span className={styles.formMark}>
                <Mail size={24} fill="currentColor" />
              </span>
              <h2>Reset Your Password</h2>
              <p>Enter your email address and we'll send you a reset link</p>
            </div>

            {error && (
              <div className={styles.errorBanner} role="alert">
                {error}
              </div>
            )}
            {success && (
              <div
                className={styles.errorBanner}
                role="alert"
                style={{
                  background: "rgba(34, 197, 94, 0.1)",
                  borderColor: "rgba(34, 197, 94, 0.3)",
                }}
              >
                <span style={{ color: "#22c55e" }}>
                  A password reset link has been sent to your email.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div
                className={`${styles.inputWrap} ${error ? styles.invalid : ""}`}
              >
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
              {error && <span className={styles.fieldError}>{error}</span>}

              <button
                className={styles.submitButton}
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 size={18} /> Sending reset link...
                  </>
                ) : (
                  <>
                    <Mail size={18} /> Send reset link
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
