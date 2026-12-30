import { useEffect, useState, useCallback, useMemo } from "react"
import {
  CopyIcon,
  CopyCopiedIcon,
  ExternalLinkSquareIcon,
  DeleteDustbin01Icon,
  GraphBarLineIcon,
  RefreshIcon,
  LinkSlantIcon,
  CheckTickCircleIcon,
  ClockIcon,
  QrIcon,
  SearchIcon,
  GraphTrendLineIcon,
  InformationCircleIcon,
  DownloadDownIcon,
  FileIcon,
  CodeIcon,
  CalendarIcon,
  LockCloseIcon,
  FireIcon,
} from "@/components/icons"
import { Switch } from "@/components/ui/switch"
import { useAuth } from "@/providers/auth-provider"
import { getUserUrls, toggleUrl, deleteUrl } from "@/lib/urls-api"
import { ApiError } from "@/lib/api"
import { formatDateTime, formatRelativeTime, enrichUrls, downloadQrCode, type EnrichedUrl } from "@/lib/url"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { QrCodeDialog } from "@/components/url-shortener/QrCodeDialog"
import { toast } from "sonner"

interface MyLinksPageProps {
  onViewAnalytics: (shortCode: string) => void
}

function exportSingleLinkData(link: EnrichedUrl, format: "csv" | "json") {
  const isExpired = link.expiresAt && new Date(link.expiresAt) < new Date()
  const status = link.isActive && !isExpired ? "Active" : isExpired ? "Expired" : "Disabled"

  if (format === "json") {
    const exportData = {
      shortCode: link.shortCode,
      shortUrl: link.shortUrl,
      originalUrl: link.originalUrl,
      createdAt: link.createdAt ? new Date(link.createdAt).toISOString() : null,
      expiresAt: link.expiresAt ? new Date(link.expiresAt).toISOString() : null,
      status,
      totalClicks: link.totalClicks,
    }
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2))
    const dlAnchor = document.createElement("a")
    dlAnchor.setAttribute("href", dataStr)
    dlAnchor.setAttribute("download", `link-${link.shortCode}.json`)
    document.body.appendChild(dlAnchor)
    dlAnchor.click()
    dlAnchor.remove()
    toast.success(`Exported /${link.shortCode} data to JSON`)
  } else {
    const headers = ["Short Code", "Short URL", "Original URL", "Created At", "Expires At", "Status", "Total Clicks"]
    const row = [
      link.shortCode,
      link.shortUrl,
      `"${(link.originalUrl || "").replace(/"/g, '""')}"`,
      link.createdAt ? new Date(link.createdAt).toISOString() : "",
      link.expiresAt ? new Date(link.expiresAt).toISOString() : "Never",
      status,
      link.totalClicks,
    ]
    const csvContent = "data:text/csv;charset=utf-8," + encodeURIComponent([headers.join(","), row.join(",")].join("\n"))
    const dlAnchor = document.createElement("a")
    dlAnchor.setAttribute("href", csvContent)
    dlAnchor.setAttribute("download", `link-${link.shortCode}.csv`)
    document.body.appendChild(dlAnchor)
    dlAnchor.click()
    dlAnchor.remove()
    toast.success(`Exported /${link.shortCode} data to CSV`)
  }
}

function exportAllLinksData(urlsList: EnrichedUrl[], format: "csv" | "json") {
  if (urlsList.length === 0) return
  if (format === "json") {
    const exportData = urlsList.map((link) => {
      const isExpired = link.expiresAt && new Date(link.expiresAt) < new Date()
      const status = link.isActive && !isExpired ? "Active" : isExpired ? "Expired" : "Disabled"
      return {
        shortCode: link.shortCode,
        shortUrl: link.shortUrl,
        originalUrl: link.originalUrl,
        createdAt: link.createdAt ? new Date(link.createdAt).toISOString() : null,
        expiresAt: link.expiresAt ? new Date(link.expiresAt).toISOString() : null,
        status,
        totalClicks: link.totalClicks,
      }
    })
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2))
    const dlAnchor = document.createElement("a")
    dlAnchor.setAttribute("href", dataStr)
    dlAnchor.setAttribute("download", `all-links-${new Date().toISOString().slice(0, 10)}.json`)
    document.body.appendChild(dlAnchor)
    dlAnchor.click()
    dlAnchor.remove()
    toast.success("Exported all links to JSON")
  } else {
    const headers = ["Short Code", "Short URL", "Original URL", "Created At", "Expires At", "Status", "Total Clicks"]
    const rows = urlsList.map((link) => {
      const isExpired = link.expiresAt && new Date(link.expiresAt) < new Date()
      const status = link.isActive && !isExpired ? "Active" : isExpired ? "Expired" : "Disabled"
      return [
        link.shortCode,
        link.shortUrl,
        `"${(link.originalUrl || "").replace(/"/g, '""')}"`,
        link.createdAt ? new Date(link.createdAt).toISOString() : "",
        link.expiresAt ? new Date(link.expiresAt).toISOString() : "Never",
        status,
        link.totalClicks,
      ].join(",")
    })
    const csvContent = "data:text/csv;charset=utf-8," + encodeURIComponent([headers.join(","), ...rows].join("\n"))
    const dlAnchor = document.createElement("a")
    dlAnchor.setAttribute("href", csvContent)
    dlAnchor.setAttribute("download", `all-links-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(dlAnchor)
    dlAnchor.click()
    dlAnchor.remove()
    toast.success("Exported all links to CSV")
  }
}

export function MyLinksPage({ onViewAnalytics }: MyLinksPageProps) {
  const { token } = useAuth()
  const [urls, setUrls] = useState<EnrichedUrl[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "expired">("all")
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null)
  const [togglingUrl, setTogglingUrl] = useState<string | null>(null)
  const [deletingUrl, setDeletingUrl] = useState<string | null>(null)
  const [confirmDeleteUrl, setConfirmDeleteUrl] = useState<string | null>(null)
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null)
  const [qrCodeCode, setQrCodeCode] = useState<string>("")
  const [detailsLink, setDetailsLink] = useState<EnrichedUrl | null>(null)

  async function handleDownload(shortUrl: string, shortCode: string) {
    try {
      await downloadQrCode(shortUrl, shortCode)
    } catch {
      toast.error("Failed to download QR code.")
    }
  }

  const load = useCallback(async () => {
    setIsLoading(true)
    setError("")
    try {
      const data = await getUserUrls(token!)
      setUrls(enrichUrls(data))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load links.")
    } finally {
      setIsLoading(false)
    }
  }, [token])

  useEffect(() => {
    load()
  }, [load])

  async function handleToggle(url: EnrichedUrl) {
    if (!url.shortCode) return
    setTogglingUrl(url.shortUrl)
    try {
      const newActive = await toggleUrl(url.shortCode, token!)
      setUrls((prev) =>
        prev.map((u) => (u.shortUrl === url.shortUrl ? { ...u, isActive: newActive } : u))
      )
      toast.success(newActive ? "Link activated." : "Link deactivated.")
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update link status.")
    } finally {
      setTogglingUrl(null)
    }
  }

  async function handleDelete(url: EnrichedUrl) {
    if (!url.shortCode) return
    setDeletingUrl(url.shortUrl)
    try {
      await deleteUrl(url.shortCode, token!)
      setUrls((prev) => prev.filter((u) => u.shortUrl !== url.shortUrl))
      toast.success("Link deleted successfully.")
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete link.")
    } finally {
      setDeletingUrl(null)
      setConfirmDeleteUrl(null)
    }
  }

  async function handleCopy(shortUrl: string) {
    await navigator.clipboard.writeText(shortUrl)
    setCopiedUrl(shortUrl)
    setTimeout(() => setCopiedUrl(null), 2000)
  }

  const activeCount = useMemo(() => {
    return urls.filter((u) => {
      const isExpired = u.expiresAt && new Date(u.expiresAt) < new Date()
      return u.isActive && !isExpired
    }).length
  }, [urls])

  const expiredCount = urls.filter((url) => url.expiresAt && new Date(url.expiresAt) < new Date()).length

  const totalClicks = useMemo(() => {
    return urls.reduce((sum, u) => sum + u.totalClicks, 0)
  }, [urls])

  const filteredUrls = useMemo(() => {
    return urls.filter((u) => {
      const isExpired = u.expiresAt && new Date(u.expiresAt) < new Date()
      const isActive = u.isActive && !isExpired

      if (statusFilter === "active" && !isActive) return false
      if (statusFilter === "expired" && !isExpired) return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matchCode = u.shortCode.toLowerCase().includes(q)
        const matchUrl = u.originalUrl?.toLowerCase().includes(q)
        const matchShortUrl = u.shortUrl.toLowerCase().includes(q)
        if (!matchCode && !matchUrl && !matchShortUrl) return false
      }

      return true
    })
  }, [urls, statusFilter, searchQuery])

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
        <RefreshIcon className="h-8 w-8 animate-spin" aria-hidden />
        <span className="text-sm">Loading your links…</span>
      </div>
    )
  }

  return (
    <div className="space-y-6 py-8">
      {/* Header */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
            My links
          </h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Manage, search, and monitor all your shortened URLs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {urls.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportAllLinksData(urls, "csv")}
              title="Download all links data as CSV"
            >
              <DownloadDownIcon className="size-3.5" aria-hidden />
              Export CSV
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshIcon className="size-3.5" aria-hidden />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-[12px] bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Summary Stat Strip */}
      {urls.length > 0 && (
        <div className="ui-shell-lg">
          <div className="grid grid-cols-3 gap-1.5">
            <div className="ui-panel min-w-0 p-2.5 @xl:p-4 flex flex-col-reverse @xl:flex-row @xl:items-center justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Total links</p>
                <p className="text-xl @xl:text-[26px] leading-none wrap-anywhere font-semibold tracking-[-0.03em] tabular-nums text-foreground mt-2">
                  {urls.length}
                </p>
              </div>
              <span className="ui-icon-tile size-7 @xl:size-9 shrink-0">
                <LinkSlantIcon className="size-4" aria-hidden />
              </span>
            </div>
            <div className="ui-panel min-w-0 p-2.5 @xl:p-4 flex flex-col-reverse @xl:flex-row @xl:items-center justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Active links</p>
                <p className="text-xl @xl:text-[26px] leading-none wrap-anywhere font-semibold tracking-[-0.03em] tabular-nums text-foreground mt-2">
                  {activeCount}
                </p>
              </div>
              <span className="ui-icon-tile size-7 @xl:size-9 shrink-0">
                <CheckTickCircleIcon className="size-4" aria-hidden />
              </span>
            </div>
            <div className="ui-panel min-w-0 p-2.5 @xl:p-4 flex flex-col-reverse @xl:flex-row @xl:items-center justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Total clicks</p>
                <p className="text-xl @xl:text-[26px] leading-none wrap-anywhere font-semibold tracking-[-0.03em] tabular-nums text-foreground mt-2">
                  {totalClicks.toLocaleString()}
                </p>
              </div>
              <span className="ui-icon-tile size-7 @xl:size-9 shrink-0">
                <GraphTrendLineIcon className="size-4" aria-hidden />
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Controls: Search and Filter Tabs */}
      {urls.length > 0 && (
        <div className="flex flex-col @xl:flex-row items-stretch @xl:items-center justify-between gap-3">
          <div className="relative min-w-0 flex-1 @xl:max-w-xs">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" aria-hidden />
            <Input
              type="text"
              aria-label="Search links"
              placeholder="Search code or URL…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 text-base @xl:text-sm h-11 @xl:h-10"
            />
          </div>

          <div className="flex items-center bg-shell p-1 rounded-[12px] border border-shell-border shadow-[inset_0_1px_0_var(--shell-highlight)] @xl:self-auto">
            {(
              [
                { id: "all", label: `All (${urls.length})` },
                { id: "active", label: `Active (${activeCount})` },
                { id: "expired", label: `Expired (${expiredCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`flex-1 @xl:flex-none px-1 @xl:px-3 py-2 @xl:py-1.5 text-xs font-medium rounded-[8px] border transition-[background-color,border-color,color,box-shadow] duration-150 cursor-pointer tabular-nums ${
                  statusFilter === opt.id
                    ? "bg-panel border-panel-border text-foreground shadow-[inset_0_1px_0_var(--shell-highlight),0_1px_2px_rgb(32_33_39/0.05)]"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {urls.length === 0 ? (
        <div className="ui-shell-lg">
          <div className="ui-panel-lg flex flex-col items-center justify-center py-20 gap-3 text-center">
            <span className="ui-icon-tile size-12">
              <LinkSlantIcon className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-semibold text-foreground">No links yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Shorten your first URL to see it here.
              </p>
            </div>
          </div>
        </div>
      ) : filteredUrls.length === 0 ? (
        <div className="ui-shell-lg">
          <div className="ui-panel-lg flex flex-col items-center justify-center py-16 gap-2 text-center">
            <SearchIcon className="size-6 text-muted-foreground opacity-50" aria-hidden />
            <p className="text-sm font-medium text-foreground">No links match your filter</p>
            <p className="text-xs text-muted-foreground">Try searching for a different code or URL.</p>
          </div>
        </div>
      ) : (
        <div className="ui-shell-lg">
          <div className="ui-panel-lg overflow-hidden">
            {/* Table header - desktop only */}
            <div className="hidden @min-[840px]:grid @min-[840px]:grid-cols-[minmax(0,1fr)_5rem_8rem_7rem_13rem] gap-4 px-5 py-3 border-b border-border bg-muted/30 text-xs font-medium text-muted-foreground">
              <div>Link details</div>
              <div className="text-right">Clicks</div>
              <div className="text-center">Status</div>
              <div>Expires</div>
              <div className="text-right">Actions</div>
            </div>

            {/* Rows */}
            <div className="divide-y divide-border">
              {filteredUrls.map((url, i) => {
                const isExpired = url.expiresAt && new Date(url.expiresAt) < new Date()
                const isActive = url.isActive && !isExpired

                return (
                  <div
                    key={`${url.shortUrl || url.shortCode || "link"}-${i}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-3 py-3 @min-[840px]:grid-cols-[minmax(0,1fr)_5rem_8rem_7rem_13rem] @min-[840px]:gap-4 @min-[840px]:px-5 @min-[840px]:py-3.5 hover:bg-muted/25 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={url.shortUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={url.shortUrl}
                          className="inline-flex max-w-full items-center gap-1 text-sm font-semibold tracking-[-0.01em] hover:underline"
                        >
                          <span className="truncate">/{url.shortCode || "—"}</span>
                          <ExternalLinkSquareIcon className="size-3 shrink-0 text-muted-foreground @min-[840px]:hidden" aria-hidden />
                        </a>
                        {url.isPasswordProtected && (
                          <span className="ui-pill-muted py-0.5 px-2 text-[10px]" title="Password protected">
                            <LockCloseIcon className="size-2.5" aria-hidden />
                            Protected
                          </span>
                        )}
                        {url.maxClicks != null && url.maxClicks > 0 && (
                          <span className="ui-pill-muted max-w-full py-0.5 px-2 text-[10px] tabular-nums" title={`Click limit of ${url.maxClicks}`}>
                            <FireIcon className="size-2.5" aria-hidden />
                            <span className="truncate">{url.totalClicks} / {url.maxClicks}</span>
                          </span>
                        )}
                      </div>
                      {url.originalUrl && (
                        <a
                          href={url.originalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={url.originalUrl}
                          className="mt-1 block truncate text-xs text-muted-foreground hover:text-foreground hover:underline"
                        >
                          {url.originalUrl}
                        </a>
                      )}
                    </div>

                    <div className="min-w-0 text-xs tabular-nums wrap-anywhere @min-[840px]:text-right">
                      <span className="font-semibold @min-[840px]:text-sm">{url.totalClicks.toLocaleString()}</span>
                      <span className="text-muted-foreground @min-[840px]:hidden"> {url.totalClicks === 1 ? "click" : "clicks"}</span>
                    </div>

                    <div className="col-start-2 row-start-1 flex items-center justify-end gap-2 @min-[840px]:col-auto @min-[840px]:row-auto @min-[840px]:justify-center">
                      {togglingUrl === url.shortUrl ? (
                        <RefreshIcon className="size-3.5 animate-spin text-muted-foreground" aria-hidden />
                      ) : (
                        <span className={isActive ? "ui-pill-active" : isExpired ? "ui-pill-warning" : "ui-pill-muted"}>
                          {isActive ? "Active" : isExpired ? "Expired" : "Paused"}
                        </span>
                      )}
                      <Switch
                        checked={isActive}
                        onCheckedChange={() => handleToggle(url)}
                        disabled={togglingUrl === url.shortUrl || !!isExpired || !url.shortCode}
                        aria-label={`Toggle /${url.shortCode} active status`}
                      />
                    </div>

                    <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground tabular-nums @min-[840px]:justify-start" title={url.expiresAt ? formatDateTime(new Date(url.expiresAt)) : undefined}>
                      <ClockIcon className="size-3 shrink-0" aria-hidden />
                      {url.expiresAt ? formatRelativeTime(new Date(url.expiresAt)) : "Never"}
                    </div>

                    <div className="col-span-full grid grid-cols-5 items-center border-t border-border pt-1 @min-[840px]:col-auto @min-[840px]:flex @min-[840px]:justify-end @min-[840px]:gap-0.5 @min-[840px]:border-0 @min-[840px]:pt-0">
                      <IconBtn title="Link details" label="Details" onClick={() => setDetailsLink(url)}>
                        <InformationCircleIcon className="size-4" aria-hidden />
                      </IconBtn>

                      <IconBtn title="View analytics" label="Stats" onClick={() => onViewAnalytics(url.shortCode)}>
                        <GraphBarLineIcon className="size-4" aria-hidden />
                      </IconBtn>

                      <IconBtn title="Copy short URL" label={copiedUrl === url.shortUrl ? "Copied" : "Copy"} onClick={() => handleCopy(url.shortUrl)}>
                        {copiedUrl === url.shortUrl ? (
                          <CopyCopiedIcon className="size-4 text-success" aria-hidden />
                        ) : (
                          <CopyIcon className="size-4" aria-hidden />
                        )}
                      </IconBtn>

                      <IconBtn
                        title="QR code" label="QR"
                        onClick={() => {
                          setQrCodeUrl(url.shortUrl)
                          setQrCodeCode(url.shortCode)
                        }}
                      >
                        <QrIcon className="size-4" aria-hidden />
                      </IconBtn>

                      <a
                        href={url.shortUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open link"
                        aria-label="Open link"
                        className="hidden @min-[840px]:flex size-8 items-center justify-center rounded-[8px] hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                      >
                        <ExternalLinkSquareIcon className="size-4" aria-hidden />
                      </a>

                      <IconBtn
                        title="Delete" label="Delete"
                        onClick={() => setConfirmDeleteUrl(url.shortUrl)}
                        className="hover:bg-destructive/12 hover:text-destructive"
                      >
                        <DeleteDustbin01Icon className="size-4" aria-hidden />
                      </IconBtn>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2.5 pb-1 text-xs text-muted-foreground tabular-nums">
            <span>
              Showing {filteredUrls.length} of {urls.length} link{urls.length !== 1 ? "s" : ""}
            </span>
            <span>
              {activeCount} active · {totalClicks.toLocaleString()} total clicks
            </span>
          </div>
        </div>
      )}

      {/* QR Code Dialog */}
      <QrCodeDialog
        isOpen={!!qrCodeUrl}
        onClose={() => setQrCodeUrl(null)}
        qrCodeUrl={qrCodeUrl}
        qrCodeCode={qrCodeCode}
        onDownload={() => handleDownload(qrCodeUrl!, qrCodeCode)}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={confirmDeleteUrl !== null} onOpenChange={(open) => { if (!open) setConfirmDeleteUrl(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Link</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete this shortened link? All click analytics history will be removed. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDeleteUrl(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                const target = urls.find(u => u.shortUrl === confirmDeleteUrl)
                if (target) handleDelete(target)
              }}
              disabled={deletingUrl !== null}
            >
              {deletingUrl ? (
                <>
                  <RefreshIcon className="h-4 w-4 animate-spin mr-2" aria-hidden />
                  Deleting...
                </>
              ) : (
                "Delete Link"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Link Details Modal */}
      <Dialog open={detailsLink !== null} onOpenChange={(open) => { if (!open) setDetailsLink(null) }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold tracking-[-0.015em]">
              <LinkSlantIcon className="h-5 w-5 text-foreground" aria-hidden />
              /{detailsLink?.shortCode} Details
            </DialogTitle>
            <DialogDescription className="text-xs">
              Complete metadata, timestamps, and export options for this link.
            </DialogDescription>
          </DialogHeader>

          {detailsLink && (
            <div className="space-y-3 py-1">
              <div className="ui-shell">
                <div className="ui-panel p-3.5 space-y-2.5">
                  <div>
                    <span className="text-[11px] font-medium text-muted-foreground block">Short URL</span>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="text-xs font-semibold tracking-[-0.01em] text-foreground truncate">{detailsLink.shortUrl}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(detailsLink.shortUrl)}
                        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        {copiedUrl === detailsLink.shortUrl ? <CopyCopiedIcon className="size-3.5 text-success" aria-hidden /> : <CopyIcon className="size-3.5" aria-hidden />}
                        <span>{copiedUrl === detailsLink.shortUrl ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                  </div>

                  {detailsLink.originalUrl && (
                    <div className="pt-2.5 border-t border-border">
                      <span className="text-[11px] font-medium text-muted-foreground block">Destination URL</span>
                      <a
                        href={detailsLink.originalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-muted-foreground hover:text-foreground hover:underline wrap-anywhere block mt-0.5"
                      >
                        {detailsLink.originalUrl}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="ui-shell">
                <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-1.5 text-xs">
                  <div className="ui-panel p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <CalendarIcon className="size-3.5" aria-hidden />
                      <span className="font-medium text-[11px]">Created</span>
                    </div>
                    <p className="font-medium text-foreground">
                      {detailsLink.createdAt ? formatDateTime(new Date(detailsLink.createdAt)) : "—"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {detailsLink.createdAt ? formatRelativeTime(new Date(detailsLink.createdAt)) : ""}
                    </p>
                  </div>

                  <div className="ui-panel p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <ClockIcon className="size-3.5" aria-hidden />
                      <span className="font-medium text-[11px]">Expires</span>
                    </div>
                    <p className="font-medium text-foreground">
                      {detailsLink.expiresAt ? formatDateTime(new Date(detailsLink.expiresAt)) : "Never"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {detailsLink.expiresAt
                        ? new Date(detailsLink.expiresAt) < new Date()
                          ? "Expired"
                          : formatRelativeTime(new Date(detailsLink.expiresAt))
                        : "No expiration set"}
                    </p>
                  </div>

                  <div className="ui-panel p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <CheckTickCircleIcon className="size-3.5" aria-hidden />
                      <span className="font-medium text-[11px]">Status</span>
                    </div>
                    <p className="font-semibold">
                      {detailsLink.expiresAt && new Date(detailsLink.expiresAt) < new Date() ? (
                        <span className="text-muted-foreground">Expired</span>
                      ) : detailsLink.isActive ? (
                        <span className="text-foreground">Active</span>
                      ) : (
                        <span className="text-muted-foreground">Paused</span>
                      )}
                    </p>
                  </div>

                  <div className="ui-panel p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <GraphTrendLineIcon className="size-3.5" aria-hidden />
                      <span className="font-medium text-[11px]">Total clicks</span>
                    </div>
                    <p className="font-semibold text-foreground text-sm tabular-nums">
                      {detailsLink.totalClicks.toLocaleString()}
                    </p>
                  </div>

                  <div className="ui-panel p-3 space-y-1 col-span-full">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <LockCloseIcon className="size-3.5" aria-hidden />
                      <span className="font-medium text-[11px]">Protection</span>
                    </div>
                    <p className="font-medium text-foreground">
                      {detailsLink.isPasswordProtected ? (
                        <span className="text-foreground font-semibold inline-flex items-center gap-1">
                          <LockCloseIcon className="size-3" aria-hidden /> Password protected
                        </span>
                      ) : (
                        <span className="text-muted-foreground">None</span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-2 sm:justify-between">
            <div className="grid min-[400px]:grid-cols-2 gap-2 w-full sm:flex sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportSingleLinkData(detailsLink!, "csv")}
                className="w-full sm:w-auto text-xs cursor-pointer gap-1.5"
              >
                <FileIcon className="h-3.5 w-3.5" aria-hidden />
                Download CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportSingleLinkData(detailsLink!, "json")}
                className="w-full sm:w-auto text-xs cursor-pointer gap-1.5"
              >
                <CodeIcon className="h-3.5 w-3.5" aria-hidden />
                Download JSON
              </Button>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <Button
                size="sm"
                onClick={() => {
                  if (detailsLink) {
                    onViewAnalytics(detailsLink.shortCode)
                    setDetailsLink(null)
                  }
                }}
                className="w-full sm:w-auto text-xs cursor-pointer gap-1.5"
              >
                <GraphBarLineIcon className="h-3.5 w-3.5" aria-hidden />
                Analytics
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function IconBtn({
  children,
  title,
  label,
  onClick,
  disabled,
  className = "",
}: {
  children: React.ReactNode
  title: string
  label: string
  onClick?: () => void
  disabled?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-12 min-w-0 flex-col gap-1 @min-[840px]:size-8 items-center justify-center rounded-[8px] hover:bg-muted transition-colors text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${className}`}
    >
      {children}
      <span className="text-[11px] leading-none @min-[840px]:hidden">{label}</span>
    </button>
  )
}
