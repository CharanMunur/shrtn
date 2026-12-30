import { useEffect, useState } from "react"
import { useAuth } from "@/providers/auth-provider"
import { useTheme } from "@/providers/theme-provider"
import { getUserUrls } from "@/lib/urls-api"
import { CheckTickCircleIcon, ShieldCheckIcon, SunIcon, MoonIcon, LaptopIcon, SparkleAi01Icon, LinkSlantIcon } from "@/components/icons"

export function PersonalInfoPage() {
  const { token, email } = useAuth()
  const { theme, setTheme } = useTheme()
  const [urlCount, setUrlCount] = useState<number | null>(null)
  const URL_LIMIT = 25

  useEffect(() => {
    if (token) {
      getUserUrls(token).then((urls) => setUrlCount(urls.length)).catch(() => {})
    }
  }, [token])

  const username = email ? email.split("@")[0] : "—"
  const usedPct = urlCount !== null ? Math.min((urlCount / URL_LIMIT) * 100, 100) : 0

  return (
    <div className="max-w-xl mx-auto py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
          Personal info
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your account details, plan, and appearance.
        </p>
      </div>

      {/* Profile */}
      <div className="ui-shell-lg">
        <div className="px-3 pt-1.5 pb-2">
          <h2 className="text-xs font-medium text-muted-foreground">Profile</h2>
        </div>
        <div className="ui-panel-lg p-3.5 @xl:p-5 space-y-4">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] @md:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2">
            <span className="ui-icon-tile size-12 rounded-[12px] text-base font-semibold shrink-0">
              {username.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-foreground truncate">{username}</p>
              <p className="text-sm text-muted-foreground truncate">{email}</p>
            </div>
            <span className="ui-pill-active col-start-2 justify-self-start @md:col-start-3">
              <ShieldCheckIcon className="size-3" aria-hidden />
              Verified
            </span>
          </div>

          <div className="grid @xl:grid-cols-2 gap-4 wrap-anywhere pt-3.5 border-t border-border">
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Username</p>
              <p className="text-sm font-medium text-foreground">{username}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Email</p>
              <p className="text-sm font-medium text-foreground">{email ?? "—"}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Plan */}
      <div className="ui-shell-lg">
        <div className="px-3 pt-1.5 pb-2">
          <h2 className="text-xs font-medium text-muted-foreground">Plan & usage</h2>
        </div>
        <div className="ui-panel-lg p-3.5 @xl:p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="ui-icon-tile size-9 shrink-0">
                <SparkleAi01Icon className="size-4" aria-hidden />
              </span>
              <div>
                <p className="font-semibold text-sm text-foreground">Free plan</p>
                <p className="text-xs text-muted-foreground">No credit card required</p>
              </div>
            </div>
            <span className="ui-pill-muted">Free</span>
          </div>

          {/* Link usage */}
          <div className="pt-3.5 border-t border-border space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <LinkSlantIcon className="size-3.5" aria-hidden />
                <span>Short links used</span>
              </div>
              <span className="font-semibold tabular-nums text-foreground">
                {urlCount !== null ? `${urlCount} / ${URL_LIMIT}` : "—"}
              </span>
            </div>
            <div className="h-1.5 w-full bg-shell border border-shell-border rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-500 ${
                  usedPct >= 100 ? "bg-destructive" : usedPct >= 80 ? "bg-[var(--warning)]" : "bg-foreground"
                }`}
                style={{ width: `${usedPct}%` }}
              />
            </div>
            {urlCount !== null && (
              <p className="text-xs text-muted-foreground text-right tabular-nums">
                {Math.max(URL_LIMIT - urlCount, 0)} remaining
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Appearance */}
      <div className="ui-shell-lg">
        <div className="px-3 pt-1.5 pb-2">
          <h2 className="text-xs font-medium text-muted-foreground">Appearance</h2>
        </div>
        <div className="ui-panel-lg p-3.5 @xl:p-5 space-y-3">
          <p className="text-xs text-muted-foreground">Choose your preferred interface theme.</p>
          <div className="grid grid-cols-3 gap-2.5">
            {([
              { id: "light", label: "Light", icon: <SunIcon className="size-4" aria-hidden /> },
              { id: "dark", label: "Dark", icon: <MoonIcon className="size-4" aria-hidden /> },
              { id: "system", label: "System", icon: <LaptopIcon className="size-4" aria-hidden /> },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={theme === t.id}
                onClick={() => setTheme(t.id)}
                className={`relative flex flex-col items-center gap-2 rounded-[10px] border py-3 px-1 @xl:p-3 text-sm font-medium transition-[background-color,border-color,color,box-shadow] duration-150 cursor-pointer ${
                  theme === t.id
                    ? "border-foreground bg-selected text-foreground"
                    : "border-border bg-panel hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                {theme === t.id && (
                  <CheckTickCircleIcon className="absolute right-1.5 top-1.5 size-3.5" aria-hidden />
                )}
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
