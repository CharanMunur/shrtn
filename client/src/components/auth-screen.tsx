import { useState, useEffect } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import {
  RefreshIcon,
  EyeOnIcon,
  EyeOffIcon,
  GoogleIcon,
  GithubIcon,
} from "@/components/icons"
import { useAuth } from "@/providers/auth-provider"
import { ApiError } from "@/lib/api"
import { notifySignedIn } from "@/lib/auth-notification"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ModeToggle } from "@/features/theme/mode-toggle"
import { toast } from "sonner"


type Tab = "login" | "register" | "verify" | "forgot" | "reset"

interface AuthScreenProps {
  initialTab?: Tab
}

export function AuthScreen({ initialTab = "login" }: AuthScreenProps) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { login, register, verifyOtp, resendOtp, forgotPassword, resetPassword } = useAuth()
  const [tab, setTab] = useState<Tab>(initialTab)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [otpCode, setOtpCode] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmNewPassword, setConfirmNewPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [error, setError] = useState("")
  const [infoMessage, setInfoMessage] = useState("")

  useEffect(() => {
    const err = searchParams.get("error")
    if (err) {
      setError(decodeURIComponent(err))
    }
  }, [searchParams])

  const handleGoogleSignIn = () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || ""
    const redirectUri = window.location.origin + "/oauth/callback/google"
    const scope = "email profile openid"
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}`
    window.location.href = authUrl
  }

  const handleGitHubSignIn = () => {
    const clientId = import.meta.env.VITE_GITHUB_CLIENT_ID || ""
    const redirectUri = window.location.origin + "/oauth/callback/github"
    const authUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=user:email`
    window.location.href = authUrl
  }

  useEffect(() => {
    if (initialTab && initialTab !== "verify" && initialTab !== "forgot" && initialTab !== "reset") {
      setTab(initialTab)
      setError("")
      setInfoMessage("")
    }
  }, [initialTab])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (tab === "verify") {
      if (!email.trim() || !otpCode.trim()) {
        setError("Email and verification code are required.")
        return
      }
      setIsLoading(true)
      setError("")
      try {
        await verifyOtp(email.trim(), otpCode.trim())
        notifySignedIn("Email verified. You’re signed in.")
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Verification failed.")
      } finally {
        setIsLoading(false)
      }
      return
    }

    if (tab === "forgot") {
      if (!email.trim()) {
        setError("Email is required.")
        return
      }
      setIsLoading(true)
      setError("")
      setInfoMessage("")
      try {
        const res = await forgotPassword(email.trim())
        toast.success(res.message || "OTP code sent to email.")
        setInfoMessage(res.message || "OTP code sent to email.")
        setTab("reset")
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Failed to send reset code.")
      } finally {
        setIsLoading(false)
      }
      return
    }

    if (tab === "reset") {
      if (!email.trim() || !otpCode.trim() || !newPassword.trim()) {
        setError("All fields are required.")
        return
      }
      if (newPassword !== confirmNewPassword) {
        setError("Passwords do not match.")
        return
      }
      setIsLoading(true)
      setError("")
      setInfoMessage("")
      try {
        const res = await resetPassword({
          email: email.trim(),
          otpCode: otpCode.trim(),
          newPassword,
        })
        toast.success(res.message || "Password reset successful.")
        setInfoMessage(res.message || "Password reset successful.")
        setTab("login")
        setShowPassword(false)
        setPassword("")
        setNewPassword("")
        setConfirmNewPassword("")
        setOtpCode("")
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Password reset failed.")
      } finally {
        setIsLoading(false)
      }
      return
    }

    if (!email.trim() || !password.trim()) {
      setError("Email and password are required.")
      return
    }
    setIsLoading(true)
    setError("")
    setInfoMessage("")
    try {
      if (tab === "login") {
        await login({ email: email.trim(), password })
        notifySignedIn()
      } else {
        const res = await register({ email: email.trim(), password })
        toast.success(res.message || "Verification code sent. Please check your inbox.")
        setInfoMessage(res.message || "Verification code sent. Please check your inbox.")
        setTab("verify")
      }
    } catch (err) {
      const errMsg = err instanceof ApiError ? err.message : "Something went wrong."
      setError(errMsg)
      if (errMsg.toLowerCase().includes("verify") || errMsg.toLowerCase().includes("verification")) {
        setTab("verify")
        setInfoMessage(errMsg)
      }
    } finally {
      setIsLoading(false)
    }
  }

  async function handleResend() {
    if (!email.trim()) {
      setError("Email is required to resend verification code.")
      return
    }
    setIsResending(true)
    setError("")
    setInfoMessage("")
    try {
      const res = await resendOtp(email.trim())
      setInfoMessage(res.message || "Verification code resent. Please check your inbox.")
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to resend code.")
    } finally {
      setIsResending(false)
    }
  }

  function switchTab(next: "login" | "register") {
    setTab(next)
    navigate(next === "login" ? "/signin" : "/signup")
    setError("")
    setInfoMessage("")
    setOtpCode("")
    setEmail("")
    setPassword("")
    setNewPassword("")
    setConfirmNewPassword("")
    setShowPassword(false)
  }

  const isOtpFlow = tab === "verify" || tab === "reset"
  const isAccountFlow = tab === "login" || tab === "register"
  const [title, description, action] = {
    login: ["Welcome back", "Sign in to manage your links and see your traffic.", "Sign in"],
    register: ["Create your account", "Shorten links and track clicks for free.", "Create account"],
    verify: ["Check your email", "Enter the six-digit code we sent to your inbox.", "Verify and sign in"],
    forgot: ["Forgot your password?", "We’ll email you a code to reset your password.", "Send reset code"],
    reset: ["Choose a new password", "Enter the code from your email and your new password.", "Reset password"],
  }[tab]

  const inputClass = "h-10 rounded-[9px] sm:h-9"
  const linkClass = "cursor-pointer font-medium text-brand-ink underline-offset-4 hover:underline"

  return (
    <div className="auth-screen flex min-h-svh flex-col bg-background text-foreground">
      <header className="flex items-center justify-between px-5 py-3 sm:px-10 sm:py-5">
        <Link to="/" aria-label="Shrtn home" className="inline-flex h-11 items-center">
          <img src="/logo.svg" alt="Shrtn" className="h-6 w-auto dark:invert" />
        </Link>
        <ModeToggle />
      </header>

      <main className="mx-auto my-auto w-full max-w-[24rem] px-5 pt-6 pb-12 sm:pb-24">
        <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.035em]">{title}</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{description}</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-[13px] font-medium">Email address</label>
            <Input
              id="auth-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading || isOtpFlow}
              className={inputClass}
              required
            />
          </div>

          {isOtpFlow && (
            <div className="space-y-1.5">
              <label htmlFor="auth-otp" className="block text-[13px] font-medium">Verification code</label>
              <Input
                id="auth-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="000000"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                disabled={isLoading}
                className={inputClass + " text-center tracking-[0.5em] tabular-nums"}
                required
              />
            </div>
          )}

          {(isAccountFlow || tab === "reset") && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-3">
                <label htmlFor="auth-password" className="text-[13px] font-medium">
                  {tab === "reset" ? "New password" : "Password"}
                </label>
                {tab === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowPassword(false)
                      setTab("forgot")
                      setError("")
                      setInfoMessage("")
                    }}
                    className={linkClass + " -my-2 py-2 text-[13px]"}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={tab === "login" ? "current-password" : "new-password"}
                  value={tab === "reset" ? newPassword : password}
                  onChange={(e) => tab === "reset" ? setNewPassword(e.target.value) : setPassword(e.target.value)}
                  disabled={isLoading}
                  className={inputClass + " pr-12"}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 grid w-10 cursor-pointer place-items-center rounded-[10px] text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOffIcon className="size-4" aria-hidden /> : <EyeOnIcon className="size-4" aria-hidden />}
                </button>
              </div>
            </div>
          )}

          {tab === "reset" && (
            <div className="space-y-1.5">
              <label htmlFor="auth-confirm-new-password" className="block text-[13px] font-medium">Confirm new password</label>
              <Input
                id="auth-confirm-new-password"
                type="password"
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                disabled={isLoading}
                className={inputClass}
                required
              />
            </div>
          )}

          {infoMessage && <p role="status" className="text-sm text-muted-foreground wrap-anywhere">{infoMessage}</p>}
          {error && <p role="alert" className="text-sm text-destructive wrap-anywhere">{error}</p>}

          <Button
            type="submit"
            disabled={isLoading}
            className="h-10 w-full rounded-[9px] text-[13px] sm:h-9"
          >
            {isLoading && <RefreshIcon className="size-4 animate-spin" aria-hidden />}
            {action}
          </Button>
        </form>

        {isAccountFlow && (
          <>
            <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex-1 border-t" />
              Or continue with
              <span className="flex-1 border-t" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" type="button" onClick={handleGoogleSignIn} className="h-10 rounded-[9px] text-[13px] sm:h-9">
                <GoogleIcon className="size-4" aria-hidden /> Google
              </Button>
              <Button variant="outline" type="button" onClick={handleGitHubSignIn} className="h-10 rounded-[9px] text-[13px] sm:h-9">
                <GithubIcon className="size-4" aria-hidden /> GitHub
              </Button>
            </div>
          </>
        )}

        {tab === "verify" && (
          <p className="mt-5 text-center text-[13px] text-muted-foreground">
            Didn’t get a code?{" "}
            <button type="button" onClick={handleResend} disabled={isResending || isLoading} className={linkClass}>
              {isResending ? "Resending…" : "Resend code"}
            </button>
          </p>
        )}

        <p className="mt-5 text-center text-[13px] text-muted-foreground">
          {isAccountFlow && (tab === "login" ? "Don’t have an account? " : "Already have an account? ")}
          <button
            type="button"
            onClick={() => switchTab(tab === "login" ? "register" : "login")}
            className={linkClass + " -my-2 py-2"}
          >
            {tab === "login" ? "Sign up" : tab === "register" ? "Sign in" : "Back to sign in"}
          </button>
        </p>
      </main>
    </div>
  )
}
