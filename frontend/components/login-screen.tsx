'use client'

import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles, Flame, Gift, Coins, Crown } from 'lucide-react'
import { login } from '@/services/authApi'
import { useAuth } from './auth-provider'
import styles from './login-screen.module.css'

export function LoginScreen() {
  const navigate = useNavigate()
  const { setSession } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) return
    setLoading(true)
    try {
      const result = await login(email, password)
      setSession({ token: result.token, email: result.user.email })
      navigate('/daily-streak')
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Unable to log in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className={styles.loginPage}>
      <div className={styles.loginShell}>
        <section className={styles.heroSide} aria-label="VELoop Rewards welcome">
          <div className={styles.brand}><span className={styles.logo}><ShieldCheck size={26} /><b>VR</b></span><span>VELoop <em>Rewards</em></span></div>
          <div className={styles.heroCopy}><span className={styles.eyebrow}><Sparkles size={14} /> YOUR DAILY REWARDS CLUB</span><h1>Small steps.<br /><span>Brighter rewards.</span></h1><p>Show up each day, build your streak, and unlock something worth celebrating.</p></div>
          <div className={styles.artStage} aria-hidden="true"><div className={styles.artGlow} /><div className={`${styles.floatIcon} ${styles.coin}`}><Coins size={39} /></div><div className={`${styles.floatIcon} ${styles.gift}`}><Gift size={53} /></div><div className={`${styles.floatIcon} ${styles.crown}`}><Crown size={58} /></div><div className={styles.artCaption}><Flame size={16} /> Your next reward is one day away</div></div>
          <div className={styles.heroFooter}>A little consistency goes a long way.</div>
        </section>
        <section className={styles.formSide}>
          <div className={styles.mobileBrand}><span className={styles.logo}><ShieldCheck size={26} /><b>VR</b></span><span>VELoop <em>Rewards</em></span></div>
          <div className={styles.formCard}>
            <div className={styles.formHeading}><span className={styles.formMark}><Flame size={19} fill="currentColor" /></span><p className={styles.eyebrow}>GOOD TO HAVE YOU BACK</p><h2>Welcome back</h2><p>Log in to continue your daily streak</p></div>
            {error && <div className={styles.errorBanner} role="alert">{error}</div>}
            <form onSubmit={handleSubmit} noValidate>
              <label className={styles.fieldLabel} htmlFor="email">Email</label>
              <div className={`${styles.inputWrap}`}><Mail size={18} /><input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} /></div>
              <label className={styles.fieldLabel} htmlFor="password">Password</label>
              <div className={`${styles.inputWrap}`}><LockKeyhole size={18} /><input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} /><button className={styles.eyeButton} type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
              <div className={styles.forgotRow}><span>Forgot password?</span></div>
              <button className={styles.submitButton} type="submit" disabled={loading}>{loading ? <><span className={styles.spinner} /> Logging in…</> : <>Log In <ArrowRight size={17} /></>}</button>
            </form>

            <div className={styles.orContainer}>
              <div className={styles.orDivider}>OR</div>
            </div>

            <GoogleLogin
              onSuccess={(response) => {
                setSession({ token: response.credential, email: response.user.email })
                navigate('/daily-streak')
              }}
              onFailure={(err) => setError(err.message)}
              onError={() => setError('Google sign-in failed.')}
              disabled={loading}
            >
              <span className={styles.googleMark} aria-hidden="true">G</span>
              {loading ? 'Connecting…' : 'Continue with Google'}
            </GoogleLogin>
          </div>
        </section>
      </div>
    </main>
  )
}