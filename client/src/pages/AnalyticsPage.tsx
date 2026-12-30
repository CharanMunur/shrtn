import { useEffect, useState, useMemo, useRef } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useAuth } from "@/providers/auth-provider"
import { getUserUrls, getUrlAnalytics } from "@/lib/urls-api"
import { ApiError } from "@/lib/api"
import { formatDateTime, formatRelativeTime, enrichUrls, type EnrichedUrl } from "@/lib/url"
import { getBrowserIcon, getOsIcon, getDeviceType, getCountryCode, type IconData } from "@/lib/icons"
import type { ClickDetailDTO, UrlAnalyticsResponse, UrlResponse } from "@/types/api"
import {
  RefreshIcon,
  GraphTrendLineIcon,
  GlobeIcon,
  LaptopIcon,
  ClockIcon,
  GraphBarLineIcon,
  PhoneIcon,
  BotIcon,
  MapPinIcon,
  ExternalLinkSquareIcon,
  MultipleCrossCancelIcon,
  CopyIcon,
  CopyCopiedIcon,
  DownloadDownIcon,
  GraphTrendLineUpwardIcon,
  ArrowDownIcon,
  MapIcon,
  LinkSlantIcon,
  ChevronDownIcon,
  CheckTickCircleIcon,
} from "@/components/icons"

import { Button } from "@/components/ui/button"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import { WorldMap } from "@/components/WorldMap"
import { Style, Avatar } from '@dicebear/core'
import definition from '@dicebear/styles/notionists.json' with { type: 'json' }

const dicebearStyle = new Style(definition);

interface AnalyticsPageProps {
  initialShortCode?: string | null
}

export function AnalyticsPage({ initialShortCode }: AnalyticsPageProps) {
  const { token } = useAuth()
  const { shortCode } = useParams()
  const navigate = useNavigate()
  const [urls, setUrls] = useState<EnrichedUrl[]>([])
  const [selectedCode, setSelectedCode] = useState<string>(shortCode ?? initialShortCode ?? "")
  const [analytics, setAnalytics] = useState<UrlAnalyticsResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [timeRange, setTimeRange] = useState<"7d" | "30d" | "all">("7d")
  const [tabGroup2, setTabGroup2] = useState<"browsers" | "os" | "devices" | "sources">("browsers")
  const [tabGroup3, setTabGroup3] = useState<"countries" | "regions" | "cities">("countries")
  const [expandedTab, setExpandedTab] = useState<"browsers" | "os" | "devices" | "sources" | "countries" | "regions" | "cities" | null>(null)
  const [copied, setCopied] = useState(false)

  const handleCopyShortUrl = () => {
    if (!analytics) return
    const fullUrl = `${window.location.origin}/${analytics.shortCode}`
    navigator.clipboard.writeText(fullUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleExportCSV = () => {
    if (!analytics) return
    const headers = ["Timestamp", "IP Address", "Country", "Region", "City", "User Agent", "Referrer", "UTM Source", "UTM Medium", "UTM Campaign"]
    const rows = (analytics.lastClicks || []).map(click => [
      click.clickedAt,
      click.ipAddress || "",
      click.country || "",
      click.region || "",
      click.city || "",
      `"${(click.userAgent || "").replace(/"/g, '""')}"`,
      `"${(click.referrer || "").replace(/"/g, '""')}"`,
      click.utmSource || "",
      click.utmMedium || "",
      click.utmCampaign || ""
    ])
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n")
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `analytics_${analytics.shortCode}_${new Date().toISOString().split("T")[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const currentLink = urls.find((link) => link.shortCode === analytics?.shortCode)
  const chartData = useMemo(() => {
    if (!analytics?.clicksByDate) return []

    // Match the server's calendar-day keys, including days with no clicks.
    const clickDates = Object.keys(analytics.clicksByDate).sort()
    const firstDay = currentLink?.createdAt?.slice(0, 10) || clickDates[0]
    if (!firstDay) return []

    // Link timestamps are zone-less LocalDateTime values. Use UTC only for day
    // arithmetic so DST and browser time zone offsets can't shift the labels.
    const now = new Date()
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
    const expiryDay = currentLink?.expiresAt?.slice(0, 10)
    let end = expiryDay ? Math.min(today, Date.parse(expiryDay)) : today
    const lastClick = clickDates.at(-1)
    if (currentLink?.maxClicks && analytics.totalClicks >= currentLink.maxClicks && lastClick) {
      end = Math.min(end, Date.parse(lastClick))
    }

    const day = 86_400_000
    const start = timeRange === "all"
      ? Date.parse(firstDay)
      : Math.max(Date.parse(firstDay), end - (timeRange === "7d" ? 6 : 29) * day)
    const formatter = new Intl.DateTimeFormat(undefined, {
      month: "short", day: "numeric", timeZone: "UTC",
    })
    const data = []
    for (let time = start; time <= end; time += day) {
      const date = new Date(time).toISOString().slice(0, 10)
      data.push({ date, label: formatter.format(time), clicks: analytics.clicksByDate[date] ?? 0 })
    }
    return data
  }, [analytics, currentLink, timeRange])

  const rangeClicks = chartData.reduce((sum, row) => sum + row.clicks, 0)
  const rangeLabel = chartData.length
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" }).formatRange(
        new Date(chartData[0].date), new Date(chartData[chartData.length - 1].date)
      )
    : "No activity"

  const chartConfig = {
    clicks: {
      label: "Clicks",
      color: "var(--brand)",
    },
  } satisfies ChartConfig

  useEffect(() => {
    ;(async () => {
      setIsLoading(true)
      setError("")
      try {
        const initialCode = shortCode ?? initialShortCode ?? ""
        const data = await getUserUrls(token!)
        const enriched = enrichUrls(data)
        setUrls(enriched)

        const activeCode = initialCode || (enriched.length > 0 ? enriched[0].shortCode : "")
        if (activeCode) {
          setSelectedCode(activeCode)
          const analyticsData = await getUrlAnalytics(activeCode, token!)
          setAnalytics(analyticsData)
        }
      } catch (err) {
        if (err instanceof ApiError) setError(err.message)
      } finally {
        setIsLoading(false)
      }
    })()
  }, [token, initialShortCode, shortCode, navigate])


  function topEntries(record: Record<string, number>, max = 8) {
    return Object.entries(record ?? {})
      .sort(([, a], [, b]) => b - a)
      .slice(0, max)
  }

  const browserEntries = analytics ? topEntries(analytics.browserBreakdown) : []
  const osEntries = analytics ? topEntries(analytics.osBreakdown) : []
  const deviceEntries = analytics ? topEntries(analytics.deviceBreakdown) : []
  const countryEntries = analytics ? topEntries(analytics.countryBreakdown) : []
  const regionEntries = analytics ? topEntries(analytics.regionBreakdown) : []
  const cityEntries = analytics ? topEntries(analytics.cityBreakdown) : []
  const referrerCategoryEntries = analytics ? topEntries(analytics.referrerCategories ?? {}) : []
  const total = analytics?.totalClicks ?? 0

  return (
    <div className="space-y-6 py-8 w-full">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
          Analytics
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Detailed click insights for your short links.
        </p>
      </div>

      {error && (
        <div className="rounded-[12px] bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-24 gap-3 text-muted-foreground">
          <RefreshIcon className="size-5 animate-spin text-brand" aria-hidden />
          <span className="text-sm">Loading analytics…</span>
        </div>
      ) : !analytics ? (
        <EmptyState urls={urls} />
      ) : (
        <div className="space-y-6">
          {/* Link context bar with command-style link switcher */}
          <div className="ui-shell-lg relative z-20">
            <div className="ui-panel-lg p-3 sm:p-3.5 flex flex-col @xl:flex-row @xl:items-center justify-between gap-3">
              <AnalyticsLinkSwitcher
                urls={urls}
                selectedCode={selectedCode}
                currentShortCode={analytics.shortCode}
                currentOriginalUrl={analytics.originalUrl}
                onSelect={(code) => navigate(`/dashboard/analytics/${code}`)}
              />

              {/* Quick Actions */}
              <div className="flex flex-wrap items-center gap-1.5 shrink-0 @xl:self-center @max-xl:[&>*]:h-10 @max-xl:[&>*]:flex-auto @max-xl:[&>*]:justify-center @max-xl:[&>*]:gap-1 @max-xl:[&>*]:px-1.5 @max-xl:[&>*]:text-xs">
                <Button variant="outline" size="sm" onClick={handleCopyShortUrl}>
                  {copied ? <CopyCopiedIcon className="size-3.5 text-success" aria-hidden /> : <CopyIcon className="size-3.5" aria-hidden />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportCSV}>
                  <DownloadDownIcon className="size-3.5" aria-hidden />
                  <span><span className="@max-sm:sr-only">Export </span>CSV</span>
                </Button>
                {analytics.originalUrl && (
                  <a
                    href={analytics.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ui-btn-light inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium"
                  >
                    <ExternalLinkSquareIcon className="size-3.5" aria-hidden />
                    <span>Visit</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Stat cards in single cohesive outer shell */}
          {(() => {
            const topCountry = countryEntries[0]
            const topCountryPct = topCountry && total ? Math.round((topCountry[1] / total) * 100) : 0

            const growth = analytics.clickGrowthPercent ?? 0
            const isPositive = growth >= 0

            return (
              <div className="ui-shell-lg">
                <div className="grid grid-cols-2 @min-[920px]:grid-cols-5 gap-1.5 @max-[920px]:[&>*:first-child]:col-span-full">
                  <MetricCard
                    icon={<GraphTrendLineIcon className="size-3.5" aria-hidden />}
                    label="Total clicks"
                    value={total.toLocaleString()}
                    subText={
                      <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                        {isPositive ? (
                          <GraphTrendLineUpwardIcon className="size-3.5 text-success" aria-hidden />
                        ) : (
                          <ArrowDownIcon className="size-3.5 text-destructive" aria-hidden />
                        )}
                        <span className={isPositive ? "text-success" : "text-destructive"}>
                          {isPositive ? `+${growth}%` : `${growth}%`} vs prior 7d
                        </span>
                      </span>
                    }
                  />
                  <MetricCard
                    icon={<ClockIcon className="size-3.5" aria-hidden />}
                    label="Peak activity"
                    value={analytics.peakTime || "No traffic"}
                    subText="Highest window"
                  />
                  <MetricCard
                    icon={<GraphBarLineIcon className="size-3.5" aria-hidden />}
                    label="Daily average"
                    value={`${analytics.avgDailyClicks ?? 0}`}
                    subText="Clicks per active day"
                  />
                  <MetricCard
                    icon={<MapPinIcon className="size-3.5" aria-hidden />}
                    label="Top location"
                    value={topCountry ? topCountry[0] : "None"}
                    subText={topCountry ? `${topCountry[1].toLocaleString()} clicks (${topCountryPct}%)` : "No location data"}
                  />
                  <MetricCard
                    icon={<MapIcon className="size-3.5" aria-hidden />}
                    label="Traffic sources"
                    value={Object.keys(analytics.referrerCategories || {}).length.toString()}
                    subText={Object.keys(analytics.referrerBreakdown || {}).length + " unique referrers"}
                  />
                </div>
              </div>
            )
          })()}

          {/* Clicks over time chart inside landing .analytics-shell frame */}
          <div className="ui-shell-lg">
            <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-3 px-3 pt-2 pb-3">
              <div>
                <h3 className="font-semibold text-sm text-foreground">Clicks over time</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Daily clicks for the selected period.
                </p>
              </div>

              {/* Time range selector */}
              <div className="flex items-center gap-0.5 bg-panel border border-panel-border p-1 rounded-[10px] self-start">
                {(
                  [
                    { id: "7d", label: "7 days" },
                    { id: "30d", label: "30 days" },
                    { id: "all", label: "All time" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={timeRange === opt.id}
                    onClick={() => setTimeRange(opt.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-[7px] transition-[background-color,color,box-shadow] duration-150 cursor-pointer ${
                      timeRange === opt.id
                        ? "bg-selected text-foreground inset-ring inset-ring-selected-border"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ui-panel-lg px-2 py-4 @xl:p-5">
              <div className="h-[210px] @xl:h-[260px] w-full">
                <ChartContainer config={chartConfig} className="aspect-auto h-full w-full">
                  <BarChart
                    data={chartData}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="clicksBarGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#54a2ff" />
                        <stop offset="100%" stopColor="#155dfc" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border/70" />
                    <XAxis
                      dataKey="label"
                      minTickGap={22}
                      tickLine={false}
                      axisLine={false}
                      className="text-[11px]"
                    />
                    <YAxis
                      width="auto"
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                      className="text-[11px]"
                    />
                    <ChartTooltip
                      cursor={{ fill: "var(--brand-soft)", opacity: 0.7 }}
                      content={<ChartTooltipContent />}
                    />
                    <Bar
                      dataKey="clicks"
                      fill="url(#clicksBarGradient)"
                      radius={[6, 6, 2, 2]}
                      maxBarSize={42}
                    />
                  </BarChart>
                </ChartContainer>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 pt-2.5 pb-1 text-xs text-muted-foreground tabular-nums">
              <span>{rangeLabel}</span>
              <span>{rangeClicks.toLocaleString()} {rangeClicks === 1 ? "click" : "clicks"}</span>
            </div>
          </div>

          {/* Browser, OS, Devices, Countries, and Location breakdowns */}
          <div className="grid grid-cols-1 @min-[740px]:grid-cols-2 gap-5">
            {/* Environment Panel */}
            <div className="ui-shell-lg flex min-w-0 flex-col @xl:h-[432px]">
              <div className="px-3 pt-2 pb-2 shrink-0 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Environment</h3>
              </div>

              <div className="ui-panel-lg flex-1 min-h-0 flex flex-col overflow-hidden">
                {/* Tabs Row */}
                <div className="flex flex-wrap justify-between @xl:justify-start border-b border-border px-2.5 @xl:px-4 gap-x-2 @xl:gap-x-5 shrink-0">
                  {(["browsers", "os", "devices", "sources"] as const).map((tab) => {
                    const active = tabGroup2 === tab
                    const label = tab === "browsers" ? "Browsers" : tab === "os" ? "OS" : tab === "devices" ? "Devices" : "Sources"
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setTabGroup2(tab)}
                        className={`text-xs font-medium cursor-pointer border-b-2 py-3 transition-colors whitespace-nowrap ${
                          active
                            ? "border-brand text-foreground"
                            : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>

                {/* Card Content */}
                <div className="flex-1 min-h-0 overflow-y-auto pt-1">
                  {tabGroup2 === "browsers" && (
                    <BreakdownTable
                      title="Browser"
                      entries={browserEntries.slice(0, 5)}
                      total={total}
                      getIcon={getBrowserIcon}
                    />
                  )}
                  {tabGroup2 === "os" && (
                    <BreakdownTable
                      title="OS"
                      entries={osEntries.slice(0, 5)}
                      total={total}
                      getIcon={getOsIcon}
                    />
                  )}
                  {tabGroup2 === "devices" && (
                    <BreakdownTable
                      title="Device"
                      entries={deviceEntries.slice(0, 5)}
                      total={total}
                      renderIcon={(name) => {
                        const k = name.toLowerCase()
                        let src = "/icons/laptop.svg"
                        if (k.includes("mobile")) src = "/icons/mobile.svg"
                        else if (k.includes("tablet")) src = "/icons/tablet.svg"
                        else if (k.includes("desktop")) src = "/icons/desktop.svg"
                        else if (k.includes("bot")) return <BotIcon className="size-4 text-muted-foreground" aria-hidden />
                        return <img src={src} className="size-4 object-contain opacity-75 dark:invert" alt={name} />
                      }}
                    />
                  )}
                  {tabGroup2 === "sources" && (
                    <BreakdownTable
                      title="Traffic source"
                      entries={referrerCategoryEntries.slice(0, 5)}
                      total={total}
                      renderIcon={() => <MapIcon className="size-4 text-muted-foreground" aria-hidden />}
                    />
                  )}
                </div>
              </div>

              {/* Shell Footer Caption */}
              <div className="flex justify-center pt-2 pb-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setExpandedTab(tabGroup2)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-brand-ink transition-colors cursor-pointer"
                >
                  <ExternalLinkSquareIcon className="size-3" aria-hidden />
                  View all
                </button>
              </div>
            </div>

            {/* Location Panel */}
            <div className="ui-shell-lg flex min-w-0 flex-col @xl:h-[432px]">
              <div className="px-3 pt-2 pb-2 shrink-0 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Location</h3>
              </div>

              <div className="ui-panel-lg flex-1 min-h-0 flex flex-col overflow-hidden">
                {/* Tabs Row */}
                <div className="flex flex-wrap justify-between @xl:justify-start border-b border-border px-2.5 @xl:px-4 gap-x-2 @xl:gap-x-5 shrink-0">
                  {(["countries", "regions", "cities"] as const).map((tab) => {
                    const active = tabGroup3 === tab
                    const label = tab === "countries" ? "Countries" : tab === "regions" ? "Regions" : "Cities"
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setTabGroup3(tab)}
                        className={`text-xs font-medium cursor-pointer border-b-2 py-3 transition-colors whitespace-nowrap ${
                          active
                            ? "border-brand text-foreground"
                            : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>

                {/* Card Content */}
                <div className="flex-1 min-h-0 overflow-y-auto pt-1">
                  {tabGroup3 === "countries" && (
                    <BreakdownTable
                      title="Country"
                      entries={countryEntries.slice(0, 5)}
                      total={total}
                      renderIcon={(name) => {
                        const code = getCountryCode(name)
                        if (code) {
                          return <span className={`fi fi-${code} shadow-2xs scale-110`} />
                        }
                        return (
                          <div className="size-5 rounded-full bg-muted flex items-center justify-center text-[10px] font-semibold text-muted-foreground uppercase">
                            {name.charAt(0)}
                          </div>
                        )
                      }}
                    />
                  )}
                  {tabGroup3 === "regions" && (
                    <BreakdownTable
                      title="Region"
                      entries={regionEntries.slice(0, 5)}
                      total={total}
                    />
                  )}
                  {tabGroup3 === "cities" && (
                    <BreakdownTable
                      title="City"
                      entries={cityEntries.slice(0, 5)}
                      total={total}
                    />
                  )}
                </div>
              </div>

              {/* Shell Footer Caption */}
              <div className="flex justify-center pt-2 pb-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setExpandedTab(tabGroup3)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-brand-ink transition-colors cursor-pointer"
                >
                  <ExternalLinkSquareIcon className="size-3" aria-hidden />
                  View all
                </button>
              </div>
            </div>
          </div>

          {/* Row 3: Geographic Map & Traffic Activity Heatmap */}
          <div className="grid grid-cols-1 @min-[940px]:grid-cols-3 gap-5 items-stretch">
            {/* World Map Geographic Distribution */}
            <div className="@min-[940px]:col-span-2 ui-shell-lg flex flex-col">
              <div className="px-3 pt-2 pb-2.5 shrink-0">
                <h3 className="text-sm font-semibold text-foreground">Geographic distribution</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Visitor click density visualized across countries.
                </p>
              </div>
              <div className="ui-panel-lg relative flex-1 min-h-[245px] @xl:min-h-[360px] @min-[940px]:min-h-0 overflow-hidden">
                <div className="absolute inset-0">
                  <WorldMap countryBreakdown={analytics ? analytics.countryBreakdown : {}} />
                </div>
              </div>
            </div>

            {/* Traffic Activity Heatmap */}
            <div className="@min-[940px]:col-span-1">
              <TrafficHeatmap heatmap={analytics.trafficHeatmap} />
            </div>
          </div>

          {/* Recent Clicks Card */}
          <div className="ui-shell-lg flex flex-col">
            <div className="px-3 pt-2 pb-2.5 shrink-0 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Recent clicks</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Select a visit to see its details.
                </p>
              </div>
              <span className="ui-pill-muted tabular-nums shrink-0">
                {Math.min(analytics.lastClicks?.length ?? 0, 10)} shown
              </span>
            </div>
            <div className="ui-panel-lg overflow-hidden divide-y divide-border">
              {!analytics.lastClicks || analytics.lastClicks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                  <ClockIcon className="size-5 opacity-40" aria-hidden />
                  <p className="text-sm">No recent clicks</p>
                </div>
              ) : (
                analytics.lastClicks.slice(0, 10).map((click, i) => (
                  <VisitRow key={`${analytics.shortCode}-${click.clickedAt}-${i}`} click={click} index={i} />
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Expanded Tab Details Modal */}
      {expandedTab !== null && (
        <div className="fixed inset-0 bg-[#171717]/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 md:p-6">
          <div className="ui-shell-lg w-full max-w-4xl flex flex-col min-w-0 h-[85dvh] shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-3 pt-1.5 pb-2.5 shrink-0">
              <h3 className="font-semibold text-sm flex items-center gap-2.5 text-foreground">
                <span className="ui-icon-tile size-7 rounded-[8px]">
                  {expandedTab === "browsers" ? (
                    <GlobeIcon className="size-3.5" aria-hidden />
                  ) : expandedTab === "os" ? (
                    <LaptopIcon className="size-3.5" aria-hidden />
                  ) : expandedTab === "devices" ? (
                    <PhoneIcon className="size-3.5" aria-hidden />
                  ) : expandedTab === "sources" ? (
                    <MapIcon className="size-3.5" aria-hidden />
                  ) : (
                    <MapPinIcon className="size-3.5" aria-hidden />
                  )}
                </span>
                {expandedTab === "browsers"
                  ? "Browsers"
                  : expandedTab === "os"
                    ? "Operating systems"
                    : expandedTab === "devices"
                      ? "Devices"
                      : expandedTab === "sources"
                        ? "Traffic sources"
                        : expandedTab === "countries"
                          ? "Countries"
                          : expandedTab === "regions"
                            ? "Regions"
                            : "Cities"}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setExpandedTab(null)}
                className="p-1.5 hover:bg-panel text-muted-foreground hover:text-foreground rounded-[8px] transition-colors cursor-pointer"
              >
                <MultipleCrossCancelIcon className="size-4" aria-hidden />
              </button>
            </div>

            {/* Modal Body */}
            <div className="ui-panel-lg min-h-0 flex-1 overflow-y-auto p-1 @xl:p-3">
              {expandedTab === "browsers" && (
                <BreakdownTable
                  title="Browser"
                  entries={analytics ? topEntries(analytics.browserBreakdown, 100) : []}
                  total={total}
                  getIcon={getBrowserIcon}
                />
              )}
              {expandedTab === "os" && (
                <BreakdownTable
                  title="OS"
                  entries={analytics ? topEntries(analytics.osBreakdown, 100) : []}
                  total={total}
                  getIcon={getOsIcon}
                />
              )}
              {expandedTab === "sources" && (
                <BreakdownTable
                  title="Traffic Source"
                  entries={referrerCategoryEntries}
                  total={total}
                  renderIcon={() => <MapIcon className="h-4 w-4 text-muted-foreground" aria-hidden />}
                />
              )}
              {expandedTab === "devices" && (
                <BreakdownTable
                  title="Device"
                  entries={analytics ? topEntries(analytics.deviceBreakdown, 100) : []}
                  total={total}
                  renderIcon={(name) => {
                    const k = name.toLowerCase()
                    let src = "/icons/laptop.svg"
                    if (k.includes("mobile")) src = "/icons/mobile.svg"
                    else if (k.includes("tablet")) src = "/icons/tablet.svg"
                    else if (k.includes("desktop")) src = "/icons/desktop.svg"
                    else if (k.includes("bot")) return <BotIcon className="h-4 w-4 text-muted-foreground" aria-hidden />
                    return <img src={src} className="h-4 w-4 object-contain opacity-70 dark:invert" alt={name} />
                  }}
                />
              )}
              {expandedTab === "countries" && (
                <BreakdownTable
                  title="Country"
                  entries={analytics ? topEntries(analytics.countryBreakdown, 100) : []}
                  total={total}
                  renderIcon={(name) => {
                    const code = getCountryCode(name)
                    if (code) {
                      return <span className={`fi fi-${code} shadow-sm scale-110`} />
                    }
                    return (
                      <div className="h-5 w-5 rounded-full bg-muted-foreground/20 flex items-center justify-center text-[10px] font-bold text-muted-foreground uppercase">
                        {name.charAt(0)}
                      </div>
                    )
                  }}
                />
              )}
              {expandedTab === "regions" && (
                <BreakdownTable
                  title="Region"
                  entries={analytics ? topEntries(analytics.regionBreakdown, 100) : []}
                  total={total}
                />
              )}
              {expandedTab === "cities" && (
                <BreakdownTable
                  title="City"
                  entries={analytics ? topEntries(analytics.cityBreakdown, 100) : []}
                  total={total}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Sub-components ──────────────────────────────────────────────────────────

function locationPart(value?: string) {
  const part = value?.trim()
  return part && !/^(unknown|n\/a|null|undefined|xx|—|-)$/i.test(part) ? part : ""
}

function VisitRow({ click, index }: { click: ClickDetailDTO; index: number }) {
  const city = locationPart(click.city)
  const region = locationPart(click.region)
  const country = locationPart(click.country)
  const countryCode = getCountryCode(country)
  const location = [...new Set([city || region, country].filter(Boolean))].join(", ")
  const browser = getBrowserIcon(click.userAgent)
  const os = getOsIcon(click.userAgent)
  const device = click.userAgent ? getDeviceType(click.userAgent) : "Unknown device"
  const referrer = click.referrer?.trim()
  const source = click.utmSource || (referrer && referrer !== "Direct / Unknown" ? referrer : "Direct or unknown")
  const avatar = useMemo(() => new Avatar(dicebearStyle, {
    backgroundColor: [],
    beardProbability: 0,
    gestureProbability: 0,
    glassesProbability: 0,
    clothesGraphicProbability: 0,
    seed: click.ipAddress || `Felix-${index}`,
  }).toString(), [click.ipAddress, index])

  const details = [
    ["IP address", click.ipAddress || "Unavailable"],
    ["Clicked at", click.clickedAt ? formatDateTime(click.clickedAt) : "Unavailable"],
    ["Device", [browser?.label, os?.label, device].filter(Boolean).join(" · ")],
    ["Referrer", referrer || "Direct or unknown"],
    ["Region", region],
    ["UTM source", click.utmSource],
    ["UTM medium", click.utmMedium],
    ["Campaign", click.utmCampaign],
  ]

  return (
    <details className="group/visit">
      <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-3.5 transition-colors hover:bg-muted/25 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring @xl:px-5 [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden="true"
          className="flex size-10 items-center justify-center overflow-hidden rounded-full border border-panel-border bg-muted"
          dangerouslySetInnerHTML={{ __html: avatar }}
        />
        <span className="grid min-w-0 gap-x-4 gap-y-1 text-xs text-muted-foreground @xl:grid-cols-[minmax(0,1fr)_auto] @xl:items-center">
          <span className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
            <span className="wrap-anywhere">{location || "Anonymous visitor"}</span>
            {countryCode && <span className={`fi fi-${countryCode} shrink-0 rounded-[2px]`} aria-hidden />}
          </span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 @xl:col-start-1 @xl:row-start-2">
            <span className="inline-flex items-center gap-1">
              {browser && <img src={browser.url} alt="" className="size-3.5 object-contain" />}
              {browser?.label || "Unknown browser"}
            </span>
            <span className="inline-flex items-center gap-1">
              {os && <img src={os.url} alt="" className="size-3.5 object-contain" />}
              {os?.label || "Unknown OS"}
            </span>
            <span className="ui-pill-muted px-2 py-0 text-[10px]">{device}</span>
          </span>
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 @xl:col-start-2 @xl:row-span-2 @xl:row-start-1 @xl:flex-col-reverse @xl:items-end">
            <span className="max-w-full truncate @xl:max-w-44">{source}</span>
            {click.clickedAt && (
              <span className="tabular-nums @xl:font-medium @xl:text-foreground">
                <span aria-hidden className="mr-2 @xl:hidden">·</span>
                {formatRelativeTime(click.clickedAt)}
              </span>
            )}
          </span>
        </span>
        <ChevronDownIcon aria-hidden className="size-4 text-muted-foreground transition-transform group-open/visit:rotate-180" />
      </summary>
      <dl className="grid gap-x-6 gap-y-3 border-t border-border bg-muted/25 px-4 py-4 @xl:grid-cols-2 @xl:pl-[72px] @xl:pr-10">
        {details.map(([name, value]) => value && (
          <div key={name} className="min-w-0">
            <dt className="text-[11px] font-medium text-muted-foreground">{name}</dt>
            <dd className="mt-1 select-text text-[13px] tabular-nums wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

function MetricCard({
  icon,
  label,
  value,
  subText,
}: {
  icon: React.ReactNode
  label: string
  value: string
  subText?: React.ReactNode
}) {
  const isLongText = value.length > 12
  const textSizeClass = isLongText
    ? "text-sm font-semibold tracking-tight text-foreground wrap-anywhere"
    : "text-xl @xl:text-[26px] leading-tight wrap-anywhere font-semibold tabular-nums tracking-[-0.03em] text-foreground"

  return (
    <div className="ui-panel p-2.5 @xl:p-4 flex flex-col justify-between gap-2.5 min-w-0">
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
        <span>{label}</span>
        <span className="text-muted-foreground/75 shrink-0">{icon}</span>
      </div>

      <div className="space-y-1 min-w-0">
        <p className={textSizeClass} title={value}>
          {value}
        </p>
        {subText && (
          <div className="text-[11px] text-muted-foreground font-normal wrap-anywhere">
            {subText}
          </div>
        )}
      </div>
    </div>
  )
}

function BreakdownTable({
  title,
  entries,
  total,
  getIcon,
  renderIcon,
}: {
  title: string
  entries: [string, number][]
  total: number
  getIcon?: (name: string) => IconData | null
  renderIcon?: (name: string) => React.ReactNode
}) {
  if (!entries.length) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground">
        <GraphBarLineIcon className="size-5 opacity-35" aria-hidden />
        <p className="text-sm">No data yet</p>
      </div>
    )
  }

  return (
    <table className="w-full text-sm">
      <thead className="sticky top-0 z-10 bg-panel text-xs text-muted-foreground">
        <tr className="border-b">
          <th scope="col" className="py-2 pl-3 text-left font-medium">{title}</th>
          <th scope="col" className="px-2 py-2 text-right font-medium">Clicks</th>
          <th scope="col" className="py-2 pr-3 text-right font-medium">Share</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border/70">
        {entries.map(([fullName, count]) => {
          const [displayName, countryName] = fullName.includes(":") ? fullName.split(":") : [fullName, ""]
          const iconData = getIcon ? getIcon(displayName) : null
          const totalPct = total ? Math.round((count / total) * 100) : 0
          const regionCityFlagCode = countryName ? getCountryCode(countryName) : null

          return (
            <tr key={fullName} className="transition-colors hover:bg-muted/25">
              <th scope="row" className="py-2.5 pl-3 text-left font-medium">
                <div className="flex items-center gap-2">
                  {/* Icon */}
                  <div className="flex size-7 shrink-0 items-center justify-center">
                    {renderIcon ? (
                      renderIcon(displayName)
                    ) : (
                      <>
                        {regionCityFlagCode ? (
                          <span className={`fi fi-${regionCityFlagCode} shadow-2xs scale-110`} />
                        ) : iconData ? (
                          <img
                            src={iconData.url}
                            alt={iconData.label}
                            className="size-5 object-contain"
                            loading="lazy"
                            onError={(e) => {
                              const el = e.currentTarget
                              el.style.display = "none"
                              const fallback = el.nextElementSibling as HTMLElement | null
                              if (fallback) fallback.style.display = "flex"
                            }}
                          />
                        ) : null}
                        <div
                          className="size-5 rounded-[6px] bg-muted items-center justify-center text-[10px] font-semibold text-muted-foreground uppercase"
                          style={{ display: (iconData || regionCityFlagCode) ? "none" : "flex" }}
                        >
                          {displayName.charAt(0)}
                        </div>
                      </>
                    )}
                  </div>

                  <span className="min-w-0 wrap-anywhere">{displayName || "Unknown"}</span>
                </div>
              </th>
              <td className="w-px whitespace-nowrap px-2 font-semibold text-right tabular-nums">{count.toLocaleString()}</td>
              <td className="w-px whitespace-nowrap pl-2 pr-3 text-right text-xs text-muted-foreground tabular-nums">{totalPct}%</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function TrafficHeatmap({ heatmap }: { heatmap: number[][] }) {
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  const HOURS = [
    "12am", "1am", "2am", "3am", "4am", "5am", "6am", "7am", "8am", "9am", "10am", "11am",
    "12pm", "1pm", "2pm", "3pm", "4pm", "5pm", "6pm", "7pm", "8pm", "9pm", "10pm", "11pm"
  ]

  const localHeatmap = useMemo(() => {
    const shifted = Array.from({ length: 7 }, () => Array(24).fill(0));
    if (!heatmap) return shifted;

    const timezoneOffsetMinutes = new Date().getTimezoneOffset();

    for (let d = 0; d < 7; d++) {
      for (let h = 0; h < 24; h++) {
        const count = heatmap[d]?.[h] ?? 0;
        if (count > 0) {
          // Shift at minute-level granularity using the middle of the hour block (30 mins)
          let totalMinutes = (d * 24 + h) * 60 + 30 - timezoneOffsetMinutes;
          
          // Wrap around a 7-day week (7 days * 24 hours * 60 minutes = 10080 minutes)
          totalMinutes = (totalMinutes % 10080 + 10080) % 10080;
          
          const totalHours = Math.floor(totalMinutes / 60);
          const localD = Math.floor(totalHours / 24);
          const localH = totalHours % 24;
          shifted[localD][localH] += count;
        }
      }
    }
    return shifted;
  }, [heatmap])

  const maxClicks = useMemo(() => {
    let m = 1
    for (let d = 0; d < 7; d++) {
      for (let h = 0; h < 24; h++) {
        if (localHeatmap[d][h] > m) {
          m = localHeatmap[d][h]
        }
      }
    }
    return m
  }, [localHeatmap])

  return (
    <div className="ui-shell-lg overflow-hidden flex flex-col">
      <div className="px-3 pt-2 pb-2.5 shrink-0">
        <h3 className="text-sm font-semibold text-foreground">Traffic activity</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Hourly click density across the week.
        </p>
      </div>

      <div className="ui-panel-lg px-2 @xl:px-3 py-4">
        <div className="min-w-0 space-y-1">
          {/* Header Row */}
          <div className="grid grid-cols-[44px_minmax(0,1fr)] items-center gap-x-2 mb-2">
            <span className="text-[10px] text-muted-foreground font-mono text-right pr-1">Hour</span>
            <div className="grid grid-cols-7 text-center text-[11px] font-medium text-muted-foreground">
              {DAYS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
          </div>

          {/* 24 Hour Rows */}
          {Array.from({ length: 24 }).map((_, hIdx) => {
            const showLabel = hIdx % 2 === 0;
            return (
              <div key={hIdx} className="grid grid-cols-[44px_minmax(0,1fr)] items-center gap-x-2">
                <span className="text-[10px] font-mono text-muted-foreground text-right pr-1 shrink-0 leading-none tabular-nums">
                  {showLabel ? HOURS[hIdx] : ""}
                </span>

                <div className="grid grid-cols-7 justify-items-center">
                  {Array.from({ length: 7 }).map((_, dIdx) => {
                    const count = localHeatmap[dIdx][hIdx]
                    const intensity = count / maxClicks
                    const opacity = count > 0 ? 0.28 + intensity * 0.72 : 1

                    const tooltipXClass = dIdx <= 1 ? "left-0" : dIdx >= 5 ? "left-auto right-0" : "left-1/2 -translate-x-1/2"
                    const tooltipYClass = hIdx <= 4 ? "top-full mt-2" : "bottom-full mb-2"
                    const tooltipAnimClass = hIdx <= 4 ? "slide-in-from-top-1" : "slide-in-from-bottom-1"

                    return (
                      <div
                        key={dIdx}
                        className="flex items-center justify-center w-5 h-4 group relative"
                      >
                        <div
                          className={`rounded-[3px] transition-[opacity,background-color] duration-200 ${
                            count > 0 ? "bg-brand" : "bg-muted"
                          }`}
                          style={{
                            width: "12px",
                            height: "12px",
                            opacity: opacity,
                          }}
                        />

                        {count > 0 && (
                          <div className={`absolute hidden group-hover:block bg-popover/95 backdrop-blur-xs border border-panel-border shadow-md rounded-[10px] p-2 min-w-[120px] z-50 animate-in fade-in zoom-in-95 duration-100 pointer-events-none text-left ${tooltipXClass} ${tooltipYClass} ${tooltipAnimClass}`}>
                            <div className="text-[10px] font-medium text-muted-foreground leading-none mb-1.5">
                              {DAYS[dIdx]} · {HOURS[hIdx]}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-foreground leading-none">
                              <div className="size-2 rounded-full bg-brand shrink-0" />
                              <span className="text-muted-foreground">Clicks</span>
                              <span className="font-semibold text-foreground ml-auto pl-4 tabular-nums">{count.toLocaleString()}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function formatCompactUrl(raw?: string | null) {
  if (!raw) return ""
  return raw.replace(/^https?:\/\//i, "").replace(/\/$/, "")
}

function AnalyticsLinkSwitcher({
  urls,
  selectedCode,
  currentShortCode,
  currentOriginalUrl,
  onSelect,
}: {
  urls: EnrichedUrl[]
  selectedCode: string
  currentShortCode: string
  currentOriginalUrl?: string | null
  onSelect: (code: string) => void
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const canSwitch = urls.length > 0

  useEffect(() => {
    if (!open) return
    const onMouseDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onMouseDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onMouseDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <div className="flex items-center gap-3 min-w-0">
        <span className="ui-icon-tile size-9 rounded-[8px] shrink-0">
          <LinkSlantIcon className="size-4" aria-hidden />
        </span>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            disabled={!canSwitch}
            aria-haspopup="listbox"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className={`inline-flex max-w-full items-center gap-1.5 rounded-[7px] px-1.5 py-0.5 -ml-1.5 text-[15px] leading-tight tracking-[-0.015em] transition-colors duration-140 outline-none focus-visible:outline-2 focus-visible:outline-ring ${
              canSwitch
                ? open
                  ? "bg-black/[0.045] dark:bg-white/[0.06] cursor-pointer"
                  : "hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer"
                : "cursor-default"
            }`}
          >
            <span className="truncate">
              <span className="text-muted-foreground font-normal">shrtn.fun/</span>
              <span className="text-foreground font-semibold">{currentShortCode}</span>
            </span>
            {canSwitch && (
              <ChevronDownIcon
                className={`size-3.5 text-muted-foreground shrink-0 transition-transform duration-150 ${open ? "rotate-180 text-foreground" : ""}`}
                aria-hidden
              />
            )}
          </button>

          <p className="text-xs text-muted-foreground truncate mt-0.5 leading-snug">
            {selectedCode === "portfolio"
              ? `Aggregated insights across ${urls.length} short links`
              : formatCompactUrl(currentOriginalUrl) || "No destination URL"}
          </p>
        </div>
      </div>

      {open && (
        <div
          role="listbox"
          aria-label="Switch short link"
          className="absolute left-0 @xl:left-12 top-full mt-1.5 z-40 w-full max-w-[248px] @xl:w-[248px] rounded-[10px] border border-panel-border bg-popover p-1 shadow-[0_8px_24px_-8px_rgb(23_23_23/0.16)]"
        >
          <div className="max-h-[240px] overflow-y-auto space-y-0.5">
            {urls.map((u) => {
              const selected = u.shortCode === currentShortCode || u.shortCode === selectedCode
              return (
                <button
                  key={u.shortCode}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onSelect(u.shortCode)
                    setOpen(false)
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-[7px] px-2.5 py-1.5 text-[13px] text-left transition-colors duration-120 cursor-pointer ${
                    selected
                      ? "bg-selected text-foreground font-medium"
                      : "text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.055]"
                  }`}
                >
                  <span className="truncate">/{u.shortCode}</span>
                  {selected && <CheckTickCircleIcon className="size-3.5 shrink-0 text-foreground" aria-hidden />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function EmptyState({ urls }: { urls: UrlResponse[] }) {
  if (urls.length === 0) {
    return (
      <div className="ui-shell-lg">
        <div className="ui-panel-lg flex flex-col items-center justify-center py-20 gap-3 text-center">
          <span className="ui-icon-tile size-12">
            <GraphBarLineIcon className="size-5" aria-hidden />
          </span>
          <p className="font-semibold text-foreground">No links yet</p>
          <p className="text-sm text-muted-foreground">Shorten your first URL to start tracking.</p>
        </div>
      </div>
    )
  }
  return (
    <div className="ui-shell-lg">
      <div className="ui-panel-lg flex flex-col items-center justify-center py-20 gap-3 text-center text-muted-foreground">
        <span className="ui-icon-tile size-12">
          <GraphBarLineIcon className="size-5" aria-hidden />
        </span>
        <p className="font-semibold text-foreground">No clicks yet</p>
        <p className="text-sm">Share your short link to start collecting analytics.</p>
      </div>
    </div>
  )
}

