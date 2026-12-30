import { useEffect } from "react"
import { useParams, useSearchParams, useNavigate } from "react-router-dom"
import { useAuth } from "@/providers/auth-provider"
import { requestJson } from "@/lib/api"
import { RefreshIcon } from "@/components/icons"
import { notifySignedIn } from "@/lib/auth-notification"

interface AuthResponse {
  token: string
  message?: string
}

const globalExchangedCodes = new Set<string>()

export function OAuthCallback() {
  const { provider } = useParams<{ provider: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { loginWithToken } = useAuth()
  const code = searchParams.get("code")
  const providerName = provider === "github" ? "GitHub" : provider === "google" ? "Google" : null

  useEffect(() => {
    if (!code || !provider) {
      navigate("/signin?error=Invalid OAuth request", { replace: true })
      return
    }

    if (globalExchangedCodes.has(code)) {
      return
    }
    globalExchangedCodes.add(code)

    const exchangeCode = async () => {
      try {
        const response = await requestJson<AuthResponse>(`/api/v1/auth/oauth/${provider}`, {
          method: "POST",
          body: { code, redirectUri: window.location.origin + `/oauth/callback/${provider}` },
        })

        // Decode the email/sub from JWT payload
        const base64Url = response.token.split(".")[1]
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/")
        const jsonPayload = decodeURIComponent(
          window
            .atob(base64)
            .split("")
            .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
            .join("")
        )
        const payload = JSON.parse(jsonPayload)
        const email = payload.sub || ""

        loginWithToken(response.token, email)
        notifySignedIn()
        navigate("/dashboard", { replace: true })
      } catch (err: any) {
        console.error("OAuth callback exchange error:", err)
        navigate(`/signin?error=${encodeURIComponent(err.message || "Failed to login with " + provider)}`, { replace: true })
      }
    }

    exchangeCode()
  }, [code, provider, navigate, loginWithToken])

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-5 bg-background px-5 text-center">
      <img src="/logo.svg" alt="Shrtn" className="h-6 w-auto dark:invert" />
      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <RefreshIcon className="size-4 motion-safe:animate-spin" aria-hidden />
        {providerName ? `Signing in with ${providerName}…` : "Signing in…"}
      </p>
    </main>
  )
}
