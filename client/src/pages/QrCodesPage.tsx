import { useEffect, useState, useCallback } from "react"
import { Link } from "react-router-dom"
import { GraphBarLineIcon, QrIcon, RefreshIcon, ExternalLinkSquareIcon, DownloadDownIcon, DeleteDustbin01Icon } from "@/components/icons"
import { useAuth } from "@/providers/auth-provider"
import { getUserUrls, generateQrCodeApi, revokeQrCodeApi, toggleUrl } from "@/lib/urls-api"
import { ApiError } from "@/lib/api"
import { enrichUrls, downloadQrCode, type EnrichedUrl } from "@/lib/url"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"

export function QrCodesPage() {
  const { token } = useAuth()
  const [urls, setUrls] = useState<EnrichedUrl[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [togglingLink, setTogglingLink] = useState<string | null>(null)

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

  async function handleToggleLink(shortCode: string) {
    setTogglingLink(shortCode)
    try {
      const newActive = await toggleUrl(shortCode, token!)
      setUrls((prev) =>
        prev.map((u) => (u.shortCode === shortCode ? { ...u, isActive: newActive } : u))
      )
      toast.success(newActive ? "Link activated." : "Link deactivated.")
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to toggle link status.")
    } finally {
      setTogglingLink(null)
    }
  }

  async function handleGenerate(shortCode: string) {
    setActionLoading(shortCode)
    try {
      await generateQrCodeApi(shortCode, token!)
      setUrls((prev) =>
        prev.map((u) => (u.shortCode === shortCode ? { ...u, hasQrCode: true } : u))
      )
      toast.success("QR Code generated successfully.")
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to generate QR Code.")
    } finally {
      setActionLoading(null)
    }
  }

  async function handleRevoke(shortCode: string) {
    setActionLoading(shortCode)
    try {
      await revokeQrCodeApi(shortCode, token!)
      setUrls((prev) =>
        prev.map((u) => (u.shortCode === shortCode ? { ...u, hasQrCode: false } : u))
      )
      toast.success("QR Code revoked.")
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to revoke QR Code.")
    } finally {
      setActionLoading(null)
    }
  }

  async function handleDownload(shortUrl: string, shortCode: string) {
    try {
      await downloadQrCode(shortUrl, shortCode)
    } catch {
      toast.error("Failed to download QR code.")
    }
  }

  const totalQr = urls.filter((u) => u.hasQrCode).length
  const activeQr = urls.filter((u) => {
    const isExpired = u.expiresAt && new Date(u.expiresAt) < new Date()
    return u.hasQrCode && u.isActive && !isExpired
  }).length

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
        <RefreshIcon className="h-8 w-8 animate-spin" aria-hidden />
        <span className="text-sm">Loading QR codes…</span>
      </div>
    )
  }

  return (
    <div className="space-y-6 py-8">
      {/* Header */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
            QR codes
          </h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Generate and manage QR codes for your short links.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} className="shrink-0">
          <RefreshIcon className="size-3.5" aria-hidden />
          Refresh
        </Button>
      </div>

      {/* Stats strip inside outer shell */}
      {urls.length > 0 && (
        <div className="ui-shell-lg">
          <div className="grid grid-cols-3 gap-1.5">
            <div className="ui-panel flex flex-col justify-between px-2.5 py-3 @xl:px-4 @xl:py-3.5">
              <p className="text-xs font-medium text-muted-foreground">Total links</p>
              <p className="text-xl @xl:text-[26px] leading-none font-semibold tracking-[-0.03em] tabular-nums text-foreground mt-2">
                {urls.length}
              </p>
            </div>
            <div className="ui-panel flex flex-col justify-between px-2.5 py-3 @xl:px-4 @xl:py-3.5">
              <p className="text-xs font-medium text-muted-foreground">QR generated</p>
              <p className="text-xl @xl:text-[26px] leading-none font-semibold tracking-[-0.03em] tabular-nums text-foreground mt-2">
                {totalQr}
              </p>
            </div>
            <div className="ui-panel flex flex-col justify-between px-2.5 py-3 @xl:px-4 @xl:py-3.5">
              <p className="text-xs font-medium text-muted-foreground">Active QRs</p>
              <p className="text-xl @xl:text-[26px] leading-none font-semibold tracking-[-0.03em] tabular-nums text-foreground mt-2">
                {activeQr}
              </p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-[12px] bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {urls.length === 0 ? (
        <div className="ui-shell-lg">
          <div className="ui-panel-lg flex flex-col items-center justify-center py-20 gap-3 text-center">
            <span className="ui-icon-tile size-12">
              <QrIcon className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-semibold text-foreground">No links found</p>
              <p className="text-sm text-muted-foreground mt-1">
                Shorten a URL first to start generating QR codes.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 @min-[552px]:grid-cols-2 @min-[840px]:grid-cols-3 @min-[1110px]:grid-cols-4 gap-4">
          {urls.map((url) => {
            const hasQr = url.hasQrCode
            const isExpired = url.expiresAt && new Date(url.expiresAt) < new Date()
            const isActive = url.isActive && !isExpired
            const loading = actionLoading === url.shortCode

            return (
              <div
                key={url.shortCode}
                className="ui-shell-lg flex min-w-0 flex-col transition-colors hover:border-input"
              >
                {/* Top gutter: shortcode + status pill + toggle */}
                <div className="flex items-center justify-between gap-2 px-2.5 pt-1.5 pb-2.5">
                  <span className="text-[13px] font-semibold tracking-[-0.01em] text-foreground truncate">
                    /{url.shortCode}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={isExpired ? "ui-pill-warning" : isActive ? "ui-pill-active" : "ui-pill-muted"}>
                      <span className="ui-status-dot" aria-hidden />
                      {isExpired ? "Expired" : isActive ? "Active" : "Paused"}
                    </span>
                    <Switch
                      checked={!!isActive}
                      onCheckedChange={() => handleToggleLink(url.shortCode)}
                      disabled={togglingLink === url.shortCode || !!isExpired}
                      aria-label="Toggle link active status"
                      size="sm"
                    />
                    {togglingLink === url.shortCode && (
                      <RefreshIcon className="size-3 animate-spin text-muted-foreground" aria-hidden />
                    )}
                  </div>
                </div>

                <div className="ui-panel-lg flex h-48 items-center justify-center px-4">
                  {hasQr && isActive ? (
                    <img
                      src={`${url.shortUrl}?format=qr`}
                      alt={`QR code for /${url.shortCode}`}
                      className="size-40 max-w-full rounded-[8px] bg-white object-contain p-2 [image-rendering:pixelated]"
                    />
                  ) : (
                    <div className="flex max-w-[190px] flex-col items-center gap-3 text-center">
                      <span className="ui-icon-tile size-10">
                        <QrIcon className="size-5" aria-hidden />
                      </span>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {isExpired
                          ? "QR unavailable because this link expired."
                          : !isActive
                            ? "Resume this link to use its QR code."
                            : "No QR code generated yet."}
                      </p>
                    </div>
                  )}
                </div>

                {/* Bottom gutter: URLs + persistent accessible actions */}
                <div className="px-2.5 pt-2.5 pb-1.5 space-y-2">
                  <div className="min-w-0 space-y-0.5">
                    <a
                      href={url.shortUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs font-medium text-foreground hover:text-brand-ink hover:underline transition-colors truncate"
                    >
                      <span className="truncate">{url.shortUrl}</span>
                      <ExternalLinkSquareIcon className="size-2.5 shrink-0 text-muted-foreground" aria-hidden />
                    </a>
                    <p
                      className="text-[11px] text-muted-foreground truncate"
                      title={url.originalUrl}
                    >
                      {url.originalUrl}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    {!isActive ? (
                      <Link
                        to={`/dashboard/analytics/${url.shortCode}`}
                        className="ui-btn-light inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[8px] text-[13px] font-medium @xl:h-8"
                      >
                        <GraphBarLineIcon className="size-3.5" aria-hidden />
                        Analytics
                      </Link>
                    ) : hasQr ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(url.shortUrl, url.shortCode)}
                        className="h-10 flex-1 @xl:h-8"
                      >
                        <DownloadDownIcon aria-hidden />
                        Download
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        disabled={loading}
                        onClick={() => handleGenerate(url.shortCode)}
                        className="h-10 flex-1 @xl:h-8"
                      >
                        {loading ? <RefreshIcon className="animate-spin" aria-hidden /> : <QrIcon aria-hidden />}
                        Generate QR
                      </Button>
                    )}
                    {hasQr && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-10 hover:text-destructive @xl:h-8"
                        onClick={() => handleRevoke(url.shortCode)}
                        disabled={loading}
                      >
                        {loading ? <RefreshIcon className="animate-spin" aria-hidden /> : <DeleteDustbin01Icon aria-hidden />}
                        Revoke
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
