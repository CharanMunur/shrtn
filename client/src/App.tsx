import { useEffect, useState, useCallback } from "react"
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom"
import { AuthProvider, useAuth } from "@/providers/auth-provider"
import { AuthScreen } from "@/components/auth-screen"
import { DashboardShell } from "@/components/dashboard-shell"
import { LandingPage } from "@/pages/LandingPage"
import { OAuthCallback } from "@/pages/OAuthCallback"
import { RefreshIcon, LockCloseIcon, EyeOnIcon, EyeOffIcon, AlertTriangleIcon, KeyLeftIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { unlockShortUrl } from "@/lib/urls-api"
import { ApiError } from "@/lib/api"

import { Toaster } from "@/components/ui/sonner"

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster />
      </AuthProvider>
    </BrowserRouter>
  )
}

function AppRoutes() {
  const { token, isHydrated } = useAuth()

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="ui-shell">
          <div className="ui-panel flex items-center gap-3 px-5 py-3.5 text-sm text-muted-foreground">
            <RefreshIcon className="size-4 animate-spin text-brand" aria-hidden />
            <span>Loading shrtn…</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/"
        element={<LandingPage />}
      />
      <Route
        path="/signin"
        element={token ? <Navigate to="/dashboard" replace /> : <AuthScreen initialTab="login" />}
      />
      <Route
        path="/signup"
        element={token ? <Navigate to="/dashboard" replace /> : <AuthScreen initialTab="register" />}
      />
      <Route
        path="/oauth/callback/:provider"
        element={token ? <Navigate to="/dashboard" replace /> : <OAuthCallback />}
      />

      {/* Protected routes */}
      <Route
        path="/dashboard/*"
        element={token ? <DashboardShell /> : <Navigate to="/signin" replace />}
      />

      {/* Public Shortcode Redirect Handler */}
      <Route path="/unlock/:shortCode" element={<RedirectHandler promptForPassword />} />
      <Route path="/:shortCode" element={<RedirectHandler />} />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function RedirectHandler({ promptForPassword = false }: { promptForPassword?: boolean }) {
  const { shortCode } = useParams()
  if (!shortCode || !/^[a-zA-Z0-9_-]+$/.test(shortCode)) return <Navigate to="/" replace />
  return <LinkAccess key={`${promptForPassword}:${shortCode}`} shortCode={shortCode} promptForPassword={promptForPassword} />
}

function LinkAccess({ shortCode, promptForPassword }: { shortCode: string; promptForPassword: boolean }) {
  const [requiresPassword, setRequiresPassword] = useState(promptForPassword)
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  const attemptUnlock = useCallback(async (pass?: string) => {
    setIsSubmitting(true)
    setError("")
    try {
      const res = await unlockShortUrl(shortCode, pass)
      if (res && res.targetUrl) {
        window.location.href = res.targetUrl
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to process link"
      if (pass === undefined && err instanceof ApiError && err.status === 401) {
        setRequiresPassword(true)
      } else {
        setError(msg)
      }
    } finally {
      setIsSubmitting(false)
    }
  }, [shortCode])

  useEffect(() => {
    // The Worker already identified protected links. Wait for the visitor's password.
    if (!promptForPassword) attemptUnlock()
  }, [promptForPassword, attemptUnlock])

  if (requiresPassword) {
    return (
      <div className="flex min-h-screen w-screen items-center justify-center bg-background px-4 py-8">
        <div className="ui-shell-lg w-full max-w-sm">
          <div className="ui-panel-lg p-6 space-y-5">
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="ui-icon-tile size-11 bg-warning-soft border-warning-border text-warning">
                <LockCloseIcon className="size-5" aria-hidden />
              </span>
              <div className="space-y-1">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  Password protected link
                </h2>
                <p className="text-xs text-muted-foreground tracking-[-0.01em]">
                  shrtn.fun/{shortCode}
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                attemptUnlock(password)
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter password to access"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isSubmitting}
                    autoFocus
                    className="h-10 w-full rounded-[10px] border border-input bg-background pl-3 pr-10 text-sm text-foreground shadow-[inset_0_1px_2px_rgb(23_24_33/0.04)] placeholder:text-muted-foreground focus-visible:border-brand-border focus-visible:ring-3 focus-visible:ring-ring/35 focus-visible:outline-none dark:bg-input/20 dark:shadow-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-1"
                  >
                    {showPassword ? <EyeOffIcon className="size-4" aria-hidden /> : <EyeOnIcon className="size-4" aria-hidden />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-[10px] bg-destructive/10 border border-destructive/20 px-3 py-2 text-xs text-destructive flex items-center gap-2">
                  <AlertTriangleIcon className="size-3.5 shrink-0" aria-hidden />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="submit"
                disabled={isSubmitting || !password.trim()}
                className="w-full h-10"
              >
                {isSubmitting ? (
                  <>
                    <RefreshIcon className="size-4 animate-spin" aria-hidden />
                    Unlocking…
                  </>
                ) : (
                  <>
                    <KeyLeftIcon className="size-4" aria-hidden />
                    Unlock & continue
                  </>
                )}
              </Button>
            </form>
          </div>
          <div className="flex items-center justify-between px-3 py-2.5 text-[11px] text-muted-foreground">
            <img src="/logo.svg" alt="shrtn" className="h-3.5 w-auto opacity-75 dark:invert" />
            <span>Protected destination</span>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-screen w-screen items-center justify-center bg-background px-4 py-8">
        <div className="ui-shell-lg w-full max-w-sm">
          <div className="ui-panel-lg p-6 space-y-3 text-center">
            <div className="mx-auto flex size-11 items-center justify-center rounded-[10px] bg-destructive/10 border border-destructive/20 text-destructive">
              <AlertTriangleIcon className="size-5" aria-hidden />
            </div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">Link unavailable</h2>
            <p className="text-sm text-muted-foreground">{error}</p>
            <div className="pt-2">
              <Button variant="outline" size="sm" onClick={() => { window.location.href = "/" }}>
                Go home
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-center py-2.5">
            <img src="/logo.svg" alt="shrtn" className="h-3.5 w-auto opacity-75 dark:invert" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="ui-shell">
        <div className="ui-panel flex items-center gap-3 px-5 py-3.5 text-sm text-muted-foreground">
          <RefreshIcon className="size-4 animate-spin text-brand" aria-hidden />
          <span>Redirecting…</span>
        </div>
      </div>
    </div>
  )
}

export default App
