"use client";

import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LockKeyhole, Loader2 } from "lucide-react";
import { resetPassword } from "@/services/authApi";
import styles from "./forgot-password-screen.module.css";

export function ResetPasswordScreen() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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
          <section className={styles.formSide}>
            <div className={styles.formCard}>
              <div className={styles.formHeading}>
                <span className={styles.formMark}>✔</span>
                <h2>Password reset</h2>
                <p>Your password has been reset. Redirecting to login…</p>
              </div>
              <div
                className={styles.errorBanner}
                role="status"
                style={{
                  background: "rgba(34, 197, 94, 0.1)",
                  borderColor: "rgba(34, 197, 94, 0.3)",
                }}
              >
                <span style={{ color: "#22c55e" }}>
                  Your password has been reset successfully.
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.loginPage}>
      <div className={styles.loginShell}>
        <section className={styles.formSide}>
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
              <div
                className={`${styles.inputWrap} ${error ? styles.invalid : ""}`}
              >
                <LockKeyhole size={18} />
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="New password"
                  minLength={6}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                />
              </div>
              <div className={`${styles.inputWrap}`}>
                <LockKeyhole size={18} />
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Confirm password"
                  minLength={6}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                />
              </div>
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
                  <>Reset Password</>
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
