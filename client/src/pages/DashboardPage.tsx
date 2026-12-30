import { useEffect, useState } from "react"
import { useAuth } from "@/providers/auth-provider"
import { getUserUrls } from "@/lib/urls-api"
import { formatRelativeTime, enrichUrls, type EnrichedUrl } from "@/lib/url"
import {
  LinkSlantIcon,
  GraphBarLineIcon,
  CheckTickCircleIcon,
  MultipleCrossCancelCircleIcon,
  GraphTrendLineUpwardIcon,
  LightningThunderElectricOnIcon,
  ClockIcon,
  ArrowRightIcon,
  PlusIcon,
} from "@/components/icons"
import { Button } from "@/components/ui/button"

interface DashboardPageProps {
  onNavigate: (page: "shorten" | "links" | "analytics") => void
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { token } = useAuth()
  const [urls, setUrls] = useState<EnrichedUrl[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    ;(async () => {
      try {
        const data = await getUserUrls(token!)
        setUrls(enrichUrls(data))
      } catch {
        // ignore
      } finally {
        setIsLoading(false)
      }
    })()
  }, [token])

  const activeUrls = urls.filter((u) => {
    const expired = u.expiresAt && new Date(u.expiresAt) < new Date()
    return u.isActive && !expired
  })
  const expiredUrls = urls.filter(
    (u) => u.expiresAt && new Date(u.expiresAt) < new Date()
  )
  const totalClicks = urls.reduce((sum, u) => sum + u.totalClicks, 0)
  const recentUrls = [...urls].slice(0, 5)

  return (
    <div className="space-y-8 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            An overview of your short links and their activity
          </p>
        </div>
        <Button onClick={() => onNavigate("shorten")}>
          <PlusIcon className="size-4" aria-hidden />
          Shorten a URL
        </Button>
      </div>

      {/* Stat strip inside a cohesive landing-style outer shell */}
      <div className="ui-shell-lg">
        <div className="grid grid-cols-2 @min-[720px]:grid-cols-4 gap-1.5">
          <StatCard
            icon={<LinkSlantIcon className="size-4" aria-hidden />}
            label="Total links"
            value={isLoading ? "—" : urls.length.toString()}
            sub="All time"
          />
          <StatCard
            icon={<CheckTickCircleIcon className="size-4" aria-hidden />}
            label="Active"
            value={isLoading ? "—" : activeUrls.length.toString()}
            sub="Currently live"
          />
          <StatCard
            icon={<MultipleCrossCancelCircleIcon className="size-4" aria-hidden />}
            label="Expired"
            value={isLoading ? "—" : expiredUrls.length.toString()}
            sub="Past expiry"
          />
          <StatCard
            icon={<GraphTrendLineUpwardIcon className="size-4" aria-hidden />}
            label="Total clicks"
            value={isLoading ? "—" : totalClicks.toLocaleString()}
            sub="Across all links"
          />
        </div>
      </div>

      {/* Quick actions as landing .feature-card siblings */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">
          Quick actions
        </h2>
        <div className="grid grid-cols-1 @min-[700px]:grid-cols-3 gap-3.5">
          <QuickAction
            icon={<LightningThunderElectricOnIcon className="size-4" aria-hidden />}
            title="Shorten a URL"
            description="Create a new short link instantly"
            actionLabel="Create link"
            onClick={() => onNavigate("shorten")}
          />
          <QuickAction
            icon={<LinkSlantIcon className="size-4" aria-hidden />}
            title="Manage links"
            description="View, toggle, or delete your links"
            actionLabel="Open library"
            onClick={() => onNavigate("links")}
          />
          <QuickAction
            icon={<GraphBarLineIcon className="size-4" aria-hidden />}
            title="View analytics"
            description="Track clicks, browsers, and OS"
            actionLabel="See insights"
            onClick={() => onNavigate("analytics")}
          />
        </div>
      </div>

      {/* Recent links inside landing .analytics-shell frame */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            Recent links
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("links")}
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-ink hover:underline cursor-pointer"
          >
            View all <ArrowRightIcon className="size-3.5" aria-hidden />
          </button>
        </div>

        <div className="ui-shell-lg">
          {isLoading ? (
            <div className="ui-panel-lg p-5 space-y-2.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 rounded-[10px] bg-muted animate-pulse" />
              ))}
            </div>
          ) : recentUrls.length === 0 ? (
            <div className="ui-panel-lg py-12 px-6 flex flex-col items-center gap-3 text-center">
              <span className="ui-icon-tile size-10">
                <LinkSlantIcon className="size-4" aria-hidden />
              </span>
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">No links yet</p>
                <p className="text-xs text-muted-foreground">
                  Create your first short link to start tracking clicks.
                </p>
              </div>
              <Button size="sm" onClick={() => onNavigate("shorten")} className="mt-1">
                Shorten your first URL
              </Button>
            </div>
          ) : (
            <>
              <div className="ui-panel-lg overflow-hidden divide-y divide-border">
                {recentUrls.map((url, i) => {
                  const isExpired = url.expiresAt && new Date(url.expiresAt) < new Date()
                  const isLive = (url.isActive !== undefined ? url.isActive : url.active) && !isExpired
                  const shortCode = url.shortCode || ""
                  return (
                    <div
                      key={`${url.shortUrl || url.shortCode || "url"}-${i}`}
                      className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-2 @xl:gap-3 px-3 @xl:px-4 py-3 hover:bg-muted/35 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="ui-icon-tile size-8 rounded-[9px] shrink-0">
                          <LinkSlantIcon className="size-3.5" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold tracking-[-0.01em] text-foreground truncate">
                            /{shortCode}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {url.shortUrl}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pl-11 @xl:gap-4 @xl:pl-0">
                        <span className="text-xs font-semibold tabular-nums text-foreground">
                          {url.totalClicks.toLocaleString()} clicks
                        </span>
                        <div className="hidden @xl:flex items-center gap-1 text-xs text-muted-foreground tabular-nums w-20 justify-end">
                          <ClockIcon className="size-3 shrink-0" aria-hidden />
                          <span className="truncate">
                            {url.expiresAt ? formatRelativeTime(new Date(url.expiresAt)) : "—"}
                          </span>
                        </div>
                        <span className={isLive ? "ui-pill-active" : isExpired ? "ui-pill-warning" : "ui-pill-muted"}>
                          <span className="ui-status-dot" aria-hidden />
                          {isLive ? "Active" : isExpired ? "Expired" : "Paused"}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="flex flex-wrap items-center gap-2 justify-between px-3 pt-2.5 pb-1 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  Showing {recentUrls.length} of {urls.length} link{urls.length === 1 ? "" : "s"}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate("links")}
                  className="inline-flex items-center gap-1 font-medium text-foreground hover:text-brand-ink transition-colors cursor-pointer"
                >
                  Open all links <ArrowRightIcon className="size-3" aria-hidden />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode
  label: string
  value: string
  sub: string
}) {
  return (
    <div className="ui-panel min-w-0 p-3 @xl:p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="text-muted-foreground/75">{icon}</span>
      </div>
      <p className="text-2xl @xl:text-[28px] wrap-anywhere leading-none font-semibold tracking-[-0.03em] tabular-nums text-foreground">
        {value}
      </p>
      <p className="text-[11px] text-muted-foreground">{sub}</p>
    </div>
  )
}

function QuickAction({
  icon,
  title,
  description,
  actionLabel,
  onClick,
}: {
  icon: React.ReactNode
  title: string
  description: string
  actionLabel: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="ui-shell text-left transition-[border-color,background-color] duration-150 hover:border-input group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="ui-panel p-4 flex items-start gap-3">
        <span className="ui-icon-tile size-9 shrink-0 mt-0.5">{icon}</span>
        <div className="min-w-0">
          <p className="font-semibold text-sm text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{description}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 justify-between px-3 pt-2.5 pb-1 text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
        <span>{actionLabel}</span>
        <ArrowRightIcon className="size-3.5" aria-hidden />
      </div>
    </button>
  )
}
